"""EXAMPLE builder: captions + YOUR B-roll inserts (+ a page where no clip fits).

Needs a B-roll folder: `pipeline.py set-broll "/path/to/b-roll"`. `media[...].src` is a path RELATIVE to that
folder (it is the same path you wrote in broll-library.md). Each media clip is cut + graded into
jobs/<slug>/clean/ by `pipeline.py clean`, so the original is never touched.

    python3 engine/scripts/pipeline.py clean --slug <slug>
"""
import json, pathlib

D = pathlib.Path(__file__).parent
CHEST = dict(x=0.5, y=0.80, fade=True)
TALK = 17.2

media = {  # `in` = source in-point (s), `dur` = seconds used (>= the shot length that shows it)
    "gym":  {"src": "Workout/lat-pulldown-gym-wide.MOV", "kind": "video", "in": 1.5, "dur": 1.3},
    "desk": {"src": "Working/typing-laptop-desk-night.MOV", "kind": "video", "in": 2.0, "dur": 2.6},
    "walk": {"src": "Lifestyle/walking-street-golden-hour.MOV", "kind": "video", "in": 0.5, "dur": 1.2, "speed": 0.5},  # speed < 1 = slow motion
}

shots = [
    {"start": 0.0, "end": 1.2, "kind": "video", "media": "gym"},       # hook on a strong picture, not a black frame
    {"start": 1.2, "end": 3.0, "kind": "aroll"},
    {"start": 3.0, "end": 5.6, "kind": "video", "media": "desk"},      # B-roll insert on a key phrase (0.5-1.5 s typical, up to ~2.6 s for a main idea)
    {"start": 5.6, "end": 11.0, "kind": "aroll"},
    {"start": 11.0, "end": 12.2, "kind": "video", "media": "walk"},
    {"start": 12.2, "end": TALK, "kind": "aroll"},
    {"start": TALK, "end": TALK + 3.0, "kind": "page", "bg": "ink"},   # end card (optional)
]

lockups = [  # B-roll lockups: put them in the clip's empty space; `scrim` darkens locally on bright or busy frames
    {"start": 0.0, "end": 1.2, "x": 0.5, "y": 0.42, "scrim": True, "size": 260, "before": "start@0.1|with@0.3", "hero": "one@0.5", "after": "~small@0.8|~win@1.0"},
    {"start": 1.2, "end": 3.0, **CHEST, "size": 280, "before": "every@1.3|single@1.6|day@1.9", "hero": "*matters.@2.3"},
    {"start": 3.0, "end": 5.6, "x": 0.5, "y": 0.4, "scrim": True, "size": 250, "before": "it@3.1|compounds@3.4", "hero": "fast@4.0", "after": "*really.@4.6"},
    {"start": 12.2, "end": TALK, **CHEST, "size": 320, "before": "go@12.5|be@12.8", "hero": "better@13.2", "after": "~today.@13.8"},
    {"start": TALK + 0.3, "end": TALK + 2.85, "x": 0.5, "y": 0.5, "size": 170,
     "before": f"one@{TALK+0.35:.2f}|small@{TALK+0.55:.2f}", "hero": f"*win@{TALK+0.85:.2f}", "after": f"daily.@{TALK+1.35:.2f}"},
]

sfx = [{"sfx": "swell_hit", "at": 0.2, "volume": 0.2}, {"sfx": "swell_hit", "at": 3.7, "volume": 0.16}, {"sfx": "boom", "at": TALK, "volume": 0.3}]

edit = {"title": "My Short", "captions": "stack", "grade": "moody", "cssGrade": {"contrast": 1.08, "saturate": 1.0, "brightness": 1.0},
        "media": media, "shots": shots, "lockups": lockups, "sfx": sfx}
(D / "edits_clean.json").write_text(json.dumps(edit, indent=1))
print("wrote edits_clean.json")
