---
name: cinematic-shorts-editor
description: Edit a raw talking-head short (under ~60 s) into a finished, captioned video. Cuts the pauses, writes stack-style captions (tight lowercase grotesk + one big hero word + serif-italic accents), covers every look-away moment, and adds B-roll inserts from the user's own B-roll folder if they set one, or clean motion-graphic pages if they did not. Use when the user says "edit this short", "edit <file>", "edit my raw clip", "make my short", or drops a raw talking-head clip and asks for an edit.
---

# Cinematic Shorts Editor

You turn one raw talking-head clip into a finished short: jump-cut, captioned, covered, rendered, mastered.
Everything runs locally: ffmpeg + whisper to cut and transcribe, Remotion to draw the captions, pages and graphics.

## 0. Find the engine and read the settings (every session)

1. `config.json` next to this file (`~/.claude/skills/cinematic-shorts-editor/config.json`, or `<project>/.claude/skills/...`) holds `engineDir`. Call it `ENGINE`.
2. Every command is `python3 ENGINE/scripts/pipeline.py <cmd>`. Call it `PIPE`.
3. Run `PIPE where`. It prints `brollMode`:

| `brollMode` | Meaning | What you do |
|---|---|---|
| `with-broll` | the user set a B-roll folder | B-roll inserts first, graphics only where no clip fits (section 6A) |
| `no-broll (captions + motion graphics)` | the user said they have none | pages + graphics cover the video (section 6B) |
| `NOT ASKED YET` | first run | **ask the setup question below, once, before anything else** |

**The setup question (first run only).** Ask exactly this, then wait:

> Do you have a B-roll folder I should cut to? Give me the folder path and I'll use those clips for inserts. If you don't have one, say "none" and I'll edit with captions, background pages and motion graphics instead. (You can change this any time.)

- Path given → `PIPE set-broll "<path>"`, then `PIPE broll-check` and catalogue new clips (`references/broll.md`).
- "none" → `PIPE set-broll --none`.
- The user can say "my B-roll is in <path>" or "no B-roll" later at any time: run the same command, nothing else changes.
- "I added B-roll" / new clips in the folder → `PIPE broll-check` and catalogue the NEW ones (`references/broll.md`).
- If `PIPE doctor` fails, tell the user exactly which line failed and its fix (`doctor` prints it). Do not start an edit until it passes.

## 1. What a finished short looks like (the contract)

- **16:9, 1920×1080, 30 fps.** (The user reframes to 9:16 themselves afterwards. If they ask for vertical, say the engine renders 16:9 and offer to explain how to reframe.)
- **Every spoken word is captioned**, with the stack caption system (`references/captions.md`). No other caption style.
- **The picture changes every ~1.5–3 s**: jump cuts, a slow punch-in (`zoom`), an insert, a page, a graphic.
- **Whenever the speaker is not looking into the camera, their face is covered** (section 3b).
- **No black first frame** and no text-less opener: the first lockup lands within 0.3 s on a strong picture.
- **No music** unless the user asks. Sound effects only: a soft hit on the hero words, one boom on the end card.
- **Exactly 2 font families** in the whole video (Inter Tight + Instrument Serif, already wired in). Never add a third.
- **Safe area:** nothing in the outer 8 %; captions never cover the eyes or mouth.

## 2. Prep, cut, words

```
PIPE prep "<raw clip>" --slug <slug>        # proxy + word-level whisper transcript. Slug = short-kebab-title
PIPE cut --slug <slug> --drop "12.3-15.0"   # removes pauses > 0.3 s, ums/uhs; --drop = raw-time retakes/false starts
PIPE words --slug <slug>                    # numbered words of the CUT timeline (the N in text@N)
```
- Read `engine/public/jobs/<slug>/transcript.txt` first. Find **retakes** (same sentence twice → keep the LAST take), false starts, "let me redo that", tangents; pass their RAW time ranges to `--drop`. Stutters inside a good run: `--excise`.
- If the footage is stored sideways (portrait pixels, landscape content): look at a frame, then `prep … --rotate cw|ccw|180`.
- If a job folder already exists, reuse its proxy/transcript; don't re-run whisper.
- Fix whisper's spellings of names/brands in your captions; write words as the speaker says them.
- If the raw is much longer than ~35 s of talk, propose the strongest single idea (hook → argument → payoff) and say what you dropped. Never trim silently.

### 3b. Eye-contact review (mandatory)
```
PIPE gaze --slug <slug>      # 2 fps contact sheets of the cut A-roll; tile i = sheet start + i × 0.5 s
```
View **every sheet**. List each range where the eyes leave the camera (sideways, up, down at notes, turned head). Blinks don't count. Pad each by 0.2 s each side; merge ranges < 0.6 s apart. Every one of these ranges must be fully covered in the plan by an insert (6A) or a page (6B). Put the ranges in the plan table.

## 4. Plan the edit

Read `references/captions.md` (always) and `references/edit-schema.md`. Then decide:

1. **Hook (0–1.5 s):** the first lockup is the strongest phrase, over a strong picture (insert or hook page). Not a greeting.
2. **Beat table:** time · spoken words · lockup (before / **HERO** / after, *accent*, ~dim, placement) · shot (A-roll / insert clip / page / graphic).
3. **Heroes:** 1 hero per 3–5 s; the key word of the phrase. 1 serif *accent* word per ~4–6 s. 1–3 big fading **chest heroes** on the payoffs.
4. **Cover plan:** every look-away range → an insert or a page. Abstract lines (numbers, steps, comparisons, "before/after") → a graphic from `references/motion-graphics.md`.
5. **End card (default on, drop if the user says no):** a 3 s ink page, the thesis in ≤ 6 words, one serif-italic hero, boom.
6. **Sound:** `swell_hit` on each hero/insert (place `at` = word start − 0.30), `boom` on the end card. Volumes 0.16–0.30.
7. **Grade:** one grade for the whole video (`moody` default; `cool`, `warm`, `bw`, `duotone`, `none`).

## 5. Show the plan and STOP

Send the user a compact plan: format + length estimate, the hook line, the beat table, the look-away ranges and how each is covered, the end-card line, sound. Wait for "go" or changes. If something they say is a lasting preference ("always put captions on the left"), repeat it back and keep it for the rest of the session.

## 6. Cover rules by mode

### 6A. `with-broll`
- Pick inserts from the user's catalogue (`brollLibrary` in `PIPE where`, i.e. `ENGINE/../broll-library.md`). 3–6 inserts per short, 0.5–1.5 s each (a main idea may hold ~2.5 s), cut in **on the hero word's frame**, out on the next phrase. Hard cuts only.
- Prefer clips whose mood/action matches the phrase; steady, dark-ish, with open space for text. Never reuse a clip in one video.
- Look-away ranges: insert first. If no clip fits, use a page from 6B for that range. Do not leave a face on screen.
- Put the lockup in the clip's empty space; `scrim: true` on bright or busy frames.
- Graphics are allowed where a clip cannot show the idea (a number, a process, a comparison).

### 6B. `no-broll`
- **Pages** (`kind: "page"`, `bg: ink | paper | blue | split`) carry the captions where the face must be hidden or the line is abstract. Alternate ink / paper / blue so it never feels like one slide; use a `glow` on the hook.
- **Motion graphics** from `references/motion-graphics.md` where a sentence has a shape: steps → `timeline`, a number → `count`/`bars`, a list → `list`/`pills`, a loop → `cycle`, before/after → `split`/`balance`, a claim to bust → `stamp`.
- A-roll shots stay the backbone; vary them with `zoom` (1.06–1.12) and `fy` (focus) so talking sections don't feel static.
- Target one change of picture every 1.5–3 s: A-roll ⇄ page/graphic.

## 7. Build

1. Write `engine/public/jobs/<slug>/make_edits.py` that emits `edits_clean.json` (templates: `ENGINE/../examples/make_edits.no_broll.example.py` and `ENGINE/../examples/make_edits.with_broll.example.py`; schema: `references/edit-schema.md`).
2. `python3 make_edits.py && PIPE clean --slug <slug>`. It grades B-roll into `clean/`, prints `WARN gap/overlap` for shot gaps (fix all) and **`uncaptioned words`** (fix all except deliberate merges, e.g. "one one ninety nine" shown as one token).
3. QA stills: `PIPE still --slug <slug> --at 0.3 --at 4.2 …` (add `--dry` to print the commands instead of running them). **Look at the PNGs** in the job folder: first frame is a picture; no line clipped at the edge; nothing on eyes/mouth; accents read as serif; dims visible; chest heroes fade; every look-away range shows no face. Fix and re-check.

## 8. Render and verify

```
PIPE render --slug <slug> --preview     # half-res check (optional)
PIPE render --slug <slug>               # -> <outputDir>/<title>.mp4 (default: <repo>/output/)
PIPE master "<output.mp4>"              # two-pass loudness to -14 LUFS
```
- If Remotion's Chrome crashes with `Target closed` / `icudtl.dat`, set `CSE_CHROME_MODE=chrome-for-testing` for the command. If the sandbox blocks Chrome, use `--dry`, run the printed command outside the sandbox, or ask the user to run it in their own terminal.
- Lower `CSE_CONCURRENCY` (default 4) if the machine runs hot. Font-fetch timeouts: use `CSE_CONCURRENCY=2`.
- Then `ffprobe` the file (duration, 1920×1080, audio stream), pull 6–8 frames with ffmpeg and look at them.
- Report: output path, final length vs raw length, what was cut, how each look-away range was covered, anything that needs their eye.

## Rules
- **Never modify, move, rename or delete the user's raw clips or B-roll.** Everything is written under `engine/public/jobs/<slug>/` and the output folder.
- This ffmpeg may have **no drawtext**. All text is drawn by Remotion.
- Paths containing `:` break ffmpeg; `pipeline.py` handles it. In raw ffmpeg calls prefix with `file:` + an absolute path.
- Props to Remotion must be `{plan: …}` (the pipeline writes `props.json`); a bare plan file renders a 5 s empty placeholder.
- Only use media the user supplied. Do not download clips, movie scenes, or other creators' videos.
- Keep the user's time: no more than one clarifying question before the plan, and only if the answer changes the edit.
