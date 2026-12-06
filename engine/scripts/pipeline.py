#!/usr/bin/env python3
"""Cinematic Shorts Editor pipeline. Run from anywhere:

  pipeline.py doctor                              check ffmpeg / whisper / node / fonts / sfx
  pipeline.py where                               print the config (engine dir, b-roll folder, output folder)
  pipeline.py set-broll "/path/to/b-roll"         tell the editor where your B-roll lives   (--none = captions + motion graphics only)
  pipeline.py broll-check                         list B-roll that is not catalogued yet
  pipeline.py broll-sheet <clip>                  8-frame contact sheet of a clip, for cataloguing
  pipeline.py prep   <raw clip> --slug S          proxy + word-level transcript
  pipeline.py cut    --slug S [--drop a-b,c-d]    jump-cut pauses, fillers and retakes
  pipeline.py gaze   --slug S                     eye-contact contact sheets of the cut A-roll
  pipeline.py words  --slug S                     numbered word list (for the text@N caption tokens)
  pipeline.py clean  --slug S [--rebuild]         edits_clean.json -> clean_plan.json (+ graded B-roll)
  pipeline.py still  --slug S --at 0.5 --at 7.2   QA stills
  pipeline.py render --slug S [--preview]         final render -> <outputDir>/<title>.mp4
  pipeline.py master <file.mp4>                   two-pass loudness master to -14 LUFS

Job files live in engine/public/jobs/<slug>/. Settings live in <repo>/studio.config.json.
"""
import argparse
import json
import os
import re
import shutil
import subprocess
import sys
from pathlib import Path

ENGINE = Path(__file__).resolve().parent.parent
REPO = ENGINE.parent
CONFIG = REPO / "studio.config.json"
LIBRARY = REPO / "broll-library.md"
FPS = 30
FILLERS = {"um", "uh", "uhm", "erm", "hmm", "mm", "ah"}
DIMS = {"short": (1920, 1080)}  # 16:9 output; reframe to 9:16 in your editor afterwards
VIDEO_EXT = {".mov", ".mp4", ".m4v", ".mkv", ".avi", ".webm"}

DEFAULTS = {"brollDir": None, "brollAsked": False, "outputDir": str(REPO / "output"), "whisperModel": "small.en"}


# ---------------------------------------------------------------- config
def cfg():
    c = dict(DEFAULTS)
    if CONFIG.exists():
        c.update(json.loads(CONFIG.read_text()))
    return c


def save_cfg(c):
    CONFIG.write_text(json.dumps(c, indent=2) + "\n")


def broll_dir():
    b = cfg().get("brollDir")
    return Path(b).expanduser() if b else None


def cmd_where(a):
    c = cfg()
    print(json.dumps({"engineDir": str(ENGINE), "repoDir": str(REPO), **c, "brollMode": "with-broll" if c["brollDir"] else
                      ("no-broll (captions + motion graphics)" if c["brollAsked"] else "NOT ASKED YET: ask the user"),
                      "brollLibrary": str(LIBRARY)}, indent=2))


def cmd_set_broll(a):
    c = cfg()
    if a.none:
        c["brollDir"], c["brollAsked"] = None, True
        save_cfg(c)
        print("B-roll: none. Edits will use captions, background pages and motion graphics only.")
        return
    p = Path(a.path).expanduser().resolve()
    if not p.is_dir():
        raise SystemExit(f"not a folder: {p}")
    n = sum(1 for f in p.rglob("*") if f.is_file() and f.suffix.lower() in VIDEO_EXT)
    c["brollDir"], c["brollAsked"] = str(p), True
    save_cfg(c)
    if not LIBRARY.exists():
        LIBRARY.write_text(
            "# B-roll library (yours, local, never uploaded)\n\n"
            "One row per clip. `path` is relative to your B-roll folder. Write what the clip SHOWS and which kind of sentence it suits.\n\n"
            "| path | length | shows | fits (mood / sentence) | text space |\n|---|---|---|---|---|\n")
    print(f"B-roll folder set: {p}  ({n} video files). Next: `broll-check` to catalogue them.")


def cmd_doctor(a):
    ok = True

    def row(name, good, hint=""):
        nonlocal ok
        ok &= bool(good)
        print(f"{'OK  ' if good else 'FAIL'} {name}" + ("" if good else f"   -> {hint}"))

    row("ffmpeg", shutil.which("ffmpeg"), "install ffmpeg (brew install ffmpeg / apt install ffmpeg)")
    row("ffprobe", shutil.which("ffprobe"), "comes with ffmpeg")
    row("whisper CLI", shutil.which("whisper"), "pip install openai-whisper")
    node = shutil.which("node")
    row("node >= 18", node and int(subprocess.run(["node", "-v"], capture_output=True, text=True).stdout.strip().lstrip("v").split(".")[0]) >= 18, "install Node 18+")
    row("engine dependencies", (ENGINE / "node_modules" / "remotion").exists(), f"cd {ENGINE} && npm install")
    row("sound effects", (ENGINE / "public" / "sfx" / "boom.wav").exists(), f"bash {ENGINE}/scripts/make_sfx.sh")
    print(f"INFO video encoder: {'h264_videotoolbox (hardware)' if has_encoder('h264_videotoolbox') else 'libx264 (software)'}")
    c = cfg()
    print("INFO B-roll:", c["brollDir"] or ("none (captions + motion graphics)" if c["brollAsked"] else "not set yet"))
    sys.exit(0 if ok else 1)


# ---------------------------------------------------------------- helpers
def job(slug):
    d = ENGINE / "public" / "jobs" / slug
    d.mkdir(parents=True, exist_ok=True)
    return d


def ff(path):
    # ffmpeg treats "Some:Folder/x.MOV" as a protocol -> force file:
    return "file:" + str(Path(path).resolve())


def run(cmd, **kw):
    cmd = [str(c) for c in cmd]
    if cmd and cmd[0] == "ffmpeg":  # low priority + capped threads so the machine stays usable
        cmd = ["nice", "-n", "15", "ffmpeg", "-threads", "4", "-filter_threads", "4", "-filter_complex_threads", "4", *cmd[1:]]
    print("$", " ".join(cmd)[:300], flush=True)
    subprocess.run(cmd, check=True, **kw)


_ENC = {}


def has_encoder(name):
    if name not in _ENC:
        out = subprocess.run(["ffmpeg", "-hide_banner", "-encoders"], capture_output=True, text=True).stdout
        _ENC[name] = name in out
    return _ENC[name]


def vcodec(bitrate="16M"):
    if os.environ.get("CSE_SOFTWARE_ENCODE") != "1" and has_encoder("h264_videotoolbox"):
        return ["-c:v", "h264_videotoolbox", "-b:v", bitrate]
    return ["-c:v", "libx264", "-preset", "veryfast", "-crf", "16", "-pix_fmt", "yuv420p"]


def probe(path):
    out = subprocess.run(
        ["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries",
         "stream=width,height:stream_side_data=rotation:format=duration", "-of", "json", ff(path)],
        capture_output=True, text=True, check=True).stdout
    j = json.loads(out)
    s = j["streams"][0]
    rot = 0
    for sd in s.get("side_data_list", []):
        rot = int(sd.get("rotation", 0))
    w, h = s["width"], s["height"]
    if abs(rot) == 90:
        w, h = h, w
    return {"w": w, "h": h, "dur": float(j["format"]["duration"])}


def fit_filter(src_w, src_h, W, H):
    """Scale/crop filter to fill WxH. Orientation mismatch -> blurred background fill."""
    if (src_h > src_w) == (H > W):
        return f"scale={W}:{H}:force_original_aspect_ratio=increase,crop={W}:{H},setsar=1"
    return (f"split[a][b];[a]scale={W}:{H}:force_original_aspect_ratio=increase,crop={W}:{H},"
            f"boxblur=40:4,eq=brightness=-0.08[bg];[b]scale={W}:{H}:force_original_aspect_ratio=decrease[fg];"
            f"[bg][fg]overlay=(W-w)/2:(H-h)/2,setsar=1")


# ---------------------------------------------------------------- prep / cut
def cmd_prep(a):
    d = job(a.slug)
    W, H = DIMS["short"]
    info = probe(a.src)
    rot = {"cw": "transpose=1,", "ccw": "transpose=2,", "180": "hflip,vflip,", "none": ""}[a.rotate]  # footage stored sideways WITHOUT rotation metadata
    if a.rotate in ("cw", "ccw"):
        info["w"], info["h"] = info["h"], info["w"]
    model = a.model or cfg()["whisperModel"]
    (d / "meta.json").write_text(json.dumps({"slug": a.slug, "source": str(Path(a.src).resolve()), "W": W, "H": H, "rotate": a.rotate, **info}, indent=2))
    vf = rot + fit_filter(info["w"], info["h"], W, H)
    run(["ffmpeg", "-v", "error", "-stats", "-y", "-i", ff(a.src), "-filter_complex", f"[0:v]{vf},fps={FPS}[v]",
         "-map", "[v]", "-map", "0:a:0", *vcodec("16M"), "-c:a", "aac", "-b:a", "192k", "-ar", "48000", d / "proxy.mp4"])
    run(["ffmpeg", "-v", "error", "-y", "-i", d / "proxy.mp4", "-ac", "1", "-ar", "16000", d / "audio.wav"])
    run(["whisper", d / "audio.wav", "--model", model, "--word_timestamps", "True", "--output_format", "json",
         "--output_dir", d, "--fp16", "False", "--verbose", "False"])
    raw = json.loads((d / "audio.json").read_text())
    words = [{"text": w["word"].strip(), "start": round(w["start"], 3), "end": round(w["end"], 3),
              "p": round(w.get("probability", 1), 2)} for s in raw["segments"] for w in s.get("words", [])]
    (d / "words_raw.json").write_text(json.dumps(words))
    lines = [f"[{s['start']:7.2f}-{s['end']:7.2f}] {s['text'].strip()}" for s in raw["segments"]]
    (d / "transcript.txt").write_text("\n".join(lines))
    print(f"\nprep done -> {d}\n{len(words)} words, {info['dur']:.1f}s. Read transcript.txt next.")


def cmd_cut(a):
    d = job(a.slug)
    words = json.loads((d / "words_raw.json").read_text())
    drops = []
    for r in filter(None, (a.drop or "").split(",")):
        s, e = r.split("-")
        drops.append((float(s), float(e)))

    def dropped(w):
        mid = (w["start"] + w["end"]) / 2
        return any(s <= mid <= e for s, e in drops)

    keep_words = [w for w in words if re.sub(r"[^a-z]", "", w["text"].lower()) not in FILLERS and not dropped(w)]
    segs = []  # speech runs, split where the pause exceeds --gap
    for w in keep_words:
        if segs and w["start"] - segs[-1]["end"] <= a.gap:
            segs[-1]["end"] = w["end"]
            segs[-1]["words"].append(w)
        else:
            segs.append({"start": w["start"], "end": w["end"], "words": [w]})
    dur = json.loads((d / "meta.json").read_text())["dur"]
    snap = lambda t: round(t * FPS) / FPS
    for s in segs:
        s["start"] = snap(max(0.0, s["start"] - a.pad))
        s["end"] = snap(min(dur, s["end"] + a.pad))
    merged = []
    for s in segs:
        if merged and s["start"] <= merged[-1]["end"]:
            merged[-1]["end"] = max(merged[-1]["end"], s["end"])
            merged[-1]["words"] += s["words"]
        else:
            merged.append(s)
    segs = [s for s in merged if s["end"] - s["start"] >= 2 / FPS]
    for r in filter(None, (a.excise or "").split(",")):  # exact raw ranges removed from inside speech runs (stutters)
        x0, x1 = (snap(float(v)) for v in r.split("-"))
        out = []
        for s in segs:
            if s["end"] <= x0 or s["start"] >= x1:
                out.append(s)
                continue
            if s["start"] < x0:
                out.append({"start": s["start"], "end": x0, "words": [w for w in s["words"] if (w["start"] + w["end"]) / 2 < x0]})
            if s["end"] > x1:
                out.append({"start": x1, "end": s["end"], "words": [w for w in s["words"] if (w["start"] + w["end"]) / 2 > x1]})
        segs = [s for s in out if s["end"] - s["start"] >= 2 / FPS]
    for r in reversed(list(filter(None, (a.prepend or "").split(",")))):  # cold open: copy a raw range in front
        s0, e0 = (snap(float(x)) for x in r.split("-"))
        segs.insert(0, {"start": s0, "end": e0, "words": [w for w in keep_words if s0 <= (w["start"] + w["end"]) / 2 <= e0]})

    out_words, offset = [], 0.0
    for s in segs:
        for w in s["words"]:
            out_words.append({"text": w["text"], "start": round(w["start"] - s["start"] + offset, 3),
                              "end": round(w["end"] - s["start"] + offset, 3)})
        offset += s["end"] - s["start"]

    parts, labels = [], []
    for i, s in enumerate(segs):
        L = s["end"] - s["start"]
        parts.append(f"[0:v]trim={s['start']:.4f}:{s['end']:.4f},setpts=PTS-STARTPTS[v{i}]")
        parts.append(f"[0:a]atrim={s['start']:.4f}:{s['end']:.4f},asetpts=PTS-STARTPTS,"
                     f"afade=t=in:d=0.012,afade=t=out:st={max(0, L - 0.012):.4f}:d=0.012[a{i}]")
        labels.append(f"[v{i}][a{i}]")
    graph = ";".join(parts) + f";{''.join(labels)}concat=n={len(segs)}:v=1:a=1[v][ar];[ar]highpass=f=80,loudnorm=I=-14:TP=-1.5:LRA=11[a]"
    (d / "cut_graph.txt").write_text(graph)
    run(["ffmpeg", "-v", "error", "-stats", "-y", "-i", d / "proxy.mp4", "-filter_complex_script", d / "cut_graph.txt",
         "-map", "[v]", "-map", "[a]", "-r", FPS, *vcodec("16M"), "-c:a", "aac", "-b:a", "192k", "-ar", "48000", d / "aroll.mp4"])
    (d / "words.json").write_text(json.dumps(out_words, indent=0))
    (d / "segments.json").write_text(json.dumps([{"start": s["start"], "end": s["end"]} for s in segs]))
    cut_len = sum(s["end"] - s["start"] for s in segs)
    lines, line, t0 = [], [], None
    for w in out_words:
        if t0 is None:
            t0 = w["start"]
        line.append(w["text"])
        if re.search(r"[.!?]$", w["text"]) or len(line) >= 14:
            lines.append(f"[{t0:7.2f}-{w['end']:7.2f}] {' '.join(line)}")
            line, t0 = [], None
    if line:
        lines.append(f"[{t0:7.2f}-{out_words[-1]['end']:7.2f}] {' '.join(line)}")
    (d / "transcript_cut.txt").write_text("\n".join(lines))
    print(f"\ncut done: {len(segs)} segments, {dur:.1f}s -> {cut_len:.1f}s. Read transcript_cut.txt, then run `words`.")


def cmd_words(a):
    """Numbered words of the CUT timeline: the N in the `text@N` caption tokens."""
    words = json.loads((job(a.slug) / "words.json").read_text())
    row = []
    for i, w in enumerate(words):
        row.append(f"{i}:{w['text']}@{w['start']:.2f}")
        if len(row) == 8:
            print("  ".join(row))
            row = []
    if row:
        print("  ".join(row))
    print(f"\n{len(words)} words, last ends at {words[-1]['end']:.2f}s")


def cmd_gaze(a):
    """Contact sheets of the cut A-roll for the eye-contact review.
    Sheet k covers [k*span, (k+1)*span); tile i (row-major) = sheet_start + i/fps seconds."""
    d = job(a.slug)
    g = d / "gaze"
    g.mkdir(exist_ok=True)
    for old in g.glob("*.jpg"):
        old.unlink()
    per = a.cols * a.rows
    run(["ffmpeg", "-v", "error", "-y", "-i", d / "aroll.mp4", "-vf", f"fps={a.fps},scale=360:-2,tile={a.cols}x{a.rows}",
         "-start_number", "0", g / "sheet_%03d.jpg"])
    span = per / a.fps
    for f in sorted(g.glob("sheet_*.jpg")):
        k = int(f.stem.split("_")[1])
        print(f"{f}  {k * span:.1f}s - {(k + 1) * span:.1f}s  (tile i = {k * span:.1f} + i*{1 / a.fps:.2f}s)")


# ---------------------------------------------------------------- b-roll catalogue
def cmd_broll_check(a):
    b = broll_dir()
    if not b:
        print("No B-roll folder is set (captions + motion graphics mode). Use `set-broll <folder>` to add one.")
        return
    lib = LIBRARY.read_text() if LIBRARY.exists() else ""
    listed = set(re.findall(r"^\| `?([^|`\n]+?)`? \|", lib, re.M)) - {"path", "---"}
    on_disk = {str(f.relative_to(b)): f for f in sorted(b.rglob("*")) if f.is_file() and f.suffix.lower() in VIDEO_EXT and not f.name.startswith(".")}
    new = [k for k in on_disk if k not in listed]
    gone = sorted(listed - set(on_disk))
    print(f"{len(on_disk)} clips in {b}, {len(listed)} catalogued.")
    for k in new:
        info = probe(on_disk[k])
        print(f"NEW      {k}  ({info['dur']:.1f}s, {'vertical' if info['h'] > info['w'] else 'horizontal'})")
    for k in gone:
        print(f"MISSING  {k}  (catalogued, file gone)")
    if not new and not gone:
        print("Library is in sync.")
    else:
        print(f"\nFor each NEW clip: `broll-sheet \"<path>\"`, look at the sheet, append a row to {LIBRARY}")


def cmd_broll_sheet(a):
    src = Path(a.src)
    if not src.is_absolute() and broll_dir() and (broll_dir() / src).exists():
        src = broll_dir() / src
    info = probe(src)
    cache = REPO / ".cache"
    cache.mkdir(exist_ok=True)
    out = Path(a.out or cache / f"sheet_{src.stem}.jpg")
    step = max(info["dur"] / 8, 0.1)
    run(["ffmpeg", "-v", "error", "-y", "-i", ff(src), "-vf", f"fps=1/{step:.3f},scale=320:-1,tile=4x2", "-frames:v", "1", out])
    print(out, f"({info['dur']:.1f}s)")


# ---------------------------------------------------------------- clean (the edit)
CLEAN_GRADES = {  # one grade per video; the same recipe on every B-roll clip keeps the look consistent
    "moody": "eq=contrast=1.08:brightness=-0.03:saturation=0.78,curves=all='0/0.04 0.5/0.47 1/0.94',colorbalance=rs=0.04:bs=-0.03:rh=0.03,vignette=PI/5",
    "cool": "eq=contrast=1.08:brightness=-0.03:saturation=0.75,curves=all='0/0.04 0.5/0.47 1/0.94',colorbalance=rs=-0.03:bs=0.05:bm=0.03,vignette=PI/5",
    "warm": "eq=contrast=1.06:saturation=1.06,colorbalance=rs=0.05:gs=0.01:bs=-0.04:rh=0.04:bh=-0.03",
    "bw": "hue=s=0,eq=contrast=1.15",
    "duotone": "format=gray,curves=all='0/0 0.45/0.1 0.55/0.9 1/1',format=rgb24,lutrgb=r='val*0.01':g='val*0.21':b='val*0.94'",
    "ui": "eq=contrast=1.04:saturation=0.96,vignette=PI/6",
    "none": "null",
}


def clean_time(v, words):
    """number, 'wN' (start of word N), 'eN' (end of word N), or 'wN+0.2'."""
    if isinstance(v, (int, float)):
        return float(v)
    m = re.fullmatch(r"([we])(\d+)([+-][\d.]+)?", v.strip())
    if not m:
        raise SystemExit(f"bad time {v!r}")
    w = words[int(m.group(2))]
    return round(w["start" if m.group(1) == "w" else "end"] + float(m.group(3) or 0), 3)


def clean_words(spec, words):
    """'text@N' (word index) or 'text@12.3' (seconds). `*` = serif italic accent, `~` = dimmed. A list or a '|'-separated string."""
    if spec is None:
        return None
    items = spec.split("|") if isinstance(spec, str) else spec
    out = []
    for it in items:
        if isinstance(it, dict):
            out.append(it)
            continue
        it = it.strip()
        dim = it.startswith("~")
        it = it.lstrip("~")
        ital = it.startswith("*")
        txt, at = it.lstrip("*").rsplit("@", 1)
        t = float(at) if "." in at else words[int(at)]["start"]
        out.append({"t": txt, "at": round(t, 3), **({"italic": True} if ital else {}), **({"color": "dim"} if dim else {})})
    return out


AT_KEYS = {"at", "linesAt", "labelAt", "markAt", "fillAt", "stopAt", "countAt", "subAt", "strike", "done"}


def retime(o, T):
    """Convert every time-like field inside a graphic (any depth) to seconds, so word tokens ('w12', 'e12+0.2') work everywhere."""
    if isinstance(o, dict):
        for k, v in list(o.items()):
            if k in AT_KEYS and isinstance(v, (int, float, str)):
                o[k] = T(v)
            elif k == "beats" and isinstance(v, list):
                o[k] = [T(x) for x in v]
            elif isinstance(v, (dict, list)):
                retime(v, T)
    elif isinstance(o, list):
        for x in o:
            retime(x, T)


def resolve_media(d, src):
    p = Path(src).expanduser()
    if p.is_absolute() and p.exists():
        return p
    for base in (d, broll_dir(), REPO):
        if base and (base / src).exists():
            return base / src
    raise SystemExit(f"media not found: {src!r} (looked in the job folder, your B-roll folder, the repo)")


def cmd_clean(a):
    d = job(a.slug)
    e = json.loads((d / "edits_clean.json").read_text())
    words = json.loads((d / "words.json").read_text())
    meta = json.loads((d / "meta.json").read_text())
    W, H = meta["W"], meta["H"]
    md = d / "clean"
    md.mkdir(exist_ok=True)
    media = {}
    for name, m in e.get("media", {}).items():
        src = resolve_media(d, m["src"])
        g = CLEAN_GRADES[m.get("grade", e.get("grade", "moody"))]
        if m.get("kind", "image") == "image":
            out = md / f"{name}.jpg"
            if a.rebuild or not out.exists():  # `in` pulls a still out of a video
                seek = ["-ss", str(m["in"])] if "in" in m else []
                run(["ffmpeg", "-v", "error", "-y", *seek, "-i", ff(src), "-frames:v", "1", "-vf", f"scale=-2:{int(H * 1.25)},{g}", "-q:v", "2", out])
        else:
            out = md / f"{name}.mp4"
            if a.rebuild or not out.exists():
                info = probe(src)
                spd = m.get("speed", 1)  # <1 = slow motion, dur stays in OUTPUT seconds
                slow = f"setpts=PTS/{spd}," if spd != 1 else ""
                fit = f"scale=-2:{H}" if m.get("fit") == "native" else fit_filter(info["w"], info["h"], W, H)
                run(["ffmpeg", "-v", "error", "-y", "-ss", str(m.get("in", 0)), "-t", str(m.get("dur", 4) * spd), "-i", ff(src), "-filter_complex",
                     f"[0:v]{slow}{fit},{g},fps={FPS}[v]", "-map", "[v]", "-an", *vcodec("20M"), out])
        media[name] = (f"jobs/{a.slug}/clean/{out.name}", m.get("kind", "image"))
    T = lambda v: clean_time(v, words)
    shots = []
    for s in e["shots"]:
        s = dict(s)
        s["start"], s["end"] = T(s["start"]), T(s["end"])
        if "media" in s:
            s["src"], s["kind"] = media[s.pop("media")]
            s["kind"] = "video" if s["kind"] == "video" else "image"
        for g in s.get("graphics", []):
            retime(g, T)
            if "media" in g:
                g["src"], kind = media[g.pop("media")]
                g["isVideo"] = kind == "video"
            if "medias" in g:
                g["srcs"] = [media[x][0] for x in g.pop("medias")]
            for k in ("left", "right", "mid"):
                if k in g:
                    g[k] = clean_words([g[k]], words)[0]
        shots.append(s)
    shots.sort(key=lambda s: s["start"])
    for x, y in zip(shots, shots[1:]):
        if abs(x["end"] - y["start"]) > 0.02:
            print(f"WARN gap/overlap {x['end']:.2f} -> {y['start']:.2f}")
    lockups = []
    for l in e["lockups"]:
        l = dict(l)
        l["start"], l["end"] = T(l["start"]), T(l["end"])
        for k in ("hero", "before", "after"):
            if k in l:
                l[k] = clean_words(l[k], words)
        if "aside" in l:
            l["aside"] = clean_words([l["aside"]], words)[0]
        lockups.append(l)
    dur = max(s["end"] for s in shots)
    sfx = [{"src": f"sfx/{x['sfx']}.wav", "at": T(x["at"]), "volume": x.get("volume", 0.25)} for x in e.get("sfx", [])]
    plan = {"title": e["title"], "captions": e.get("captions", "stack"), "format": "short", "width": W, "height": H, "fps": FPS, "durationSec": round(dur, 3),
            "aroll": f"jobs/{a.slug}/aroll.mp4", "shots": shots, "lockups": lockups, "sfx": sfx, "grade": e.get("cssGrade", {}),
            "tags": [{**t, "start": T(t["start"]), "end": T(t["end"])} for t in e.get("tags", [])],
            "badges": [{**b, "start": T(b["start"]), "end": T(b["end"])} for b in e.get("badges", [])]}
    if "counter" in e:
        c = e["counter"]
        plan["counter"] = {**c, "start": T(c["start"]), "end": T(c["end"]), "items": [{"n": it["n"], "at": T(it["at"])} for it in c["items"]]}
    (d / "clean_plan.json").write_text(json.dumps(plan, indent=1))
    shown = [w for l in lockups for k in ("hero", "before", "after") for w in (l.get(k) or [])]
    shown += [l["aside"] for l in lockups if "aside" in l]
    shown += [g[k] for s in shots for g in s.get("graphics", []) for k in ("left", "right", "mid") if k in g]
    spoken = {i for w in shown for i, ww in enumerate(words) if abs(ww["start"] - w["at"]) < 0.001}
    missing = [f"{i}:{w['text']}" for i, w in enumerate(words) if i not in spoken]
    print(f"plan: {len(shots)} shots, {len(lockups)} lockups, {len(media)} media, {dur:.1f}s")
    if missing:
        print("uncaptioned words:", " ".join(missing))


# ---------------------------------------------------------------- still / render / master
DRY = False


def remotion(args):
    if DRY:  # print the command; run it from engine/ yourself
        import shlex
        print("(cd " + shlex.quote(str(ENGINE)) + " && npx remotion " + " ".join(shlex.quote(str(x)) for x in args) + ")")
        return
    run(["npx", "remotion", *args], cwd=ENGINE)


def props_file(d):
    p = d / "props.json"  # the composition takes {plan: ...}; a bare plan file is ignored (renders a 5 s empty default)
    p.write_text(json.dumps({"plan": json.loads((d / "clean_plan.json").read_text())}))
    return p


def cmd_still(a):
    d = job(a.slug)
    props = props_file(d)
    for t in a.at:
        frame = int(float(t) * FPS)
        remotion(["still", "src/index.ts", "Clean", str(d / f"still_{frame}.png"), f"--props={props}", f"--frame={frame}", "--scale=0.5"])


def cmd_render(a):
    d = job(a.slug)
    plan = json.loads((d / "clean_plan.json").read_text())
    safe = re.sub(r'[\\/:*?"<>|]', "-", plan["title"]).strip()
    if a.preview:
        out, extra = d / "preview.mp4", ["--scale=0.5", "--crf=28"]
    else:
        out = Path(cfg()["outputDir"]).expanduser() / f"{safe}.mp4"
        out.parent.mkdir(parents=True, exist_ok=True)
        hw = os.environ.get("CSE_SOFTWARE_ENCODE") != "1" and has_encoder("h264_videotoolbox")
        extra = ["--hardware-acceleration=if-possible", "--video-bitrate=24M", "--color-space=bt709"] if hw else ["--crf=14", "--x264-preset=slow", "--color-space=bt709"]
    remotion(["render", "src/index.ts", "Clean", str(out), f"--props={props_file(d)}", "--codec=h264", "--audio-codec=aac", "--audio-bitrate=320k",
              f"--concurrency={os.environ.get('CSE_CONCURRENCY', '4')}", *extra])
    if not DRY:
        print(f"\nrendered -> {out}")


def cmd_master(a):
    """Two-pass loudnorm of a finished render to -14 LUFS / -1.5 dBTP (short-form platform level). Video is copied."""
    src = Path(a.file)
    first = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", ff(src), "-af", "loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json",
                            "-f", "null", "-"], capture_output=True, text=True).stderr
    m = json.loads(first[first.rindex("{"):first.rindex("}") + 1])
    af = (f"loudnorm=I=-14:TP=-1.5:LRA=11:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}"
          f":measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true")
    tmp = src.with_name(src.stem + ".mastering.mp4")
    run(["ffmpeg", "-v", "error", "-y", "-i", ff(src), "-c:v", "copy", "-af", af, "-c:a", "aac", "-b:a", "320k", "-ar", "48000", tmp])
    tmp.replace(src)
    print(f"mastered {src.name}: was {m['input_i']} LUFS -> -14")


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sp = p.add_subparsers(dest="cmd", required=True)
    sp.add_parser("doctor")
    sp.add_parser("where")
    x = sp.add_parser("set-broll"); x.add_argument("path", nargs="?"); x.add_argument("--none", action="store_true")
    sp.add_parser("broll-check")
    x = sp.add_parser("broll-sheet"); x.add_argument("src"); x.add_argument("--out")
    x = sp.add_parser("prep"); x.add_argument("src"); x.add_argument("--slug", required=True)
    x.add_argument("--model"); x.add_argument("--rotate", choices=["none", "cw", "ccw", "180"], default="none")
    x = sp.add_parser("cut"); x.add_argument("--slug", required=True); x.add_argument("--drop", default="")
    x.add_argument("--gap", type=float, default=0.3); x.add_argument("--pad", type=float, default=0.08)
    x.add_argument("--prepend", default="", help="raw ranges a-b,c-d copied before the cut (cold open)")
    x.add_argument("--excise", default="", help="exact raw ranges a-b,c-d cut out of speech runs (stutters)")
    x = sp.add_parser("words"); x.add_argument("--slug", required=True)
    x = sp.add_parser("gaze"); x.add_argument("--slug", required=True); x.add_argument("--fps", type=float, default=2)
    x.add_argument("--cols", type=int, default=5); x.add_argument("--rows", type=int, default=4)
    x = sp.add_parser("clean"); x.add_argument("--slug", required=True); x.add_argument("--rebuild", action="store_true")
    x = sp.add_parser("still"); x.add_argument("--slug", required=True); x.add_argument("--at", action="append", required=True); x.add_argument("--dry", action="store_true")
    x = sp.add_parser("render"); x.add_argument("--slug", required=True); x.add_argument("--preview", action="store_true"); x.add_argument("--dry", action="store_true")
    x = sp.add_parser("master"); x.add_argument("file")
    a = p.parse_args()
    global DRY
    DRY = getattr(a, "dry", False)
    if a.cmd == "set-broll" and not a.none and not a.path:
        p.error("give a folder, or --none")
    {"doctor": cmd_doctor, "where": cmd_where, "set-broll": cmd_set_broll, "broll-check": cmd_broll_check, "broll-sheet": cmd_broll_sheet,
     "prep": cmd_prep, "cut": cmd_cut, "words": cmd_words, "gaze": cmd_gaze, "clean": cmd_clean, "still": cmd_still, "render": cmd_render,
     "master": cmd_master}[a.cmd](a)


if __name__ == "__main__":
    sys.exit(main())
