"""EXAMPLE builder: captions + background pages + motion graphics, NO B-roll.

Copy to engine/public/jobs/<slug>/make_edits.py, change the times/words to your transcript
(`pipeline.py words --slug <slug>` prints the numbered words), run it, then:
    python3 engine/scripts/pipeline.py clean --slug <slug>

Times are seconds on the CUT timeline. Word tokens: "text@N" (N = word index) or "text@12.3" (seconds).
`*word` = serif italic accent, `~word` = dimmed. This example uses seconds so it is self-contained.
"""
import json, pathlib

D = pathlib.Path(__file__).parent
LEFT = dict(x=0.34, y=0.30, align="right")      # small stack left of the face, at eye level
CHEST = dict(x=0.5, y=0.80, fade=True)          # big hero on the chest, fading at the bottom
TALK = 17.2                                      # where the talking ends -> the end card starts

shots = [
    # hook: a dark page with a soft glow, first lockup lands in the first 0.3 s
    {"start": 0.0, "end": 1.2, "kind": "page", "bg": "ink", "glow": {"x": 0.5, "y": 0.5, "r": 700, "o": 0.35}},
    {"start": 1.2, "end": 3.0, "kind": "aroll"},
    # a look-away / abstract line: cover the face with a page + a diagram that draws the sentence
    {"start": 3.0, "end": 5.6, "kind": "page", "bg": "blue", "graphics": [
        {"type": "orbit", "x": 0.5, "y": 0.62, "r": 150, "at": 3.2, "linesAt": 4.0, "label": "the rule", "labelAt": 4.6}]},
    {"start": 5.6, "end": 8.6, "kind": "page", "bg": "paper", "graphics": [
        {"type": "timeline", "y": 0.62, "at": 5.8, "steps": [
            {"top": "STEP 1", "label": "pick one", "at": 6.2},
            {"top": "STEP 2", "label": "do it daily", "at": 7.0},
            {"top": "STEP 3", "label": "keep score", "at": 7.8}]}]},
    {"start": 8.6, "end": 11.0, "kind": "aroll", "zoom": 1.08, "fy": 0.35},   # a slow punch-in keeps talking sections alive
    {"start": 11.0, "end": 13.3, "kind": "aroll"},
    {"start": 13.3, "end": 14.2, "kind": "page", "bg": "ink", "graphics": [
        {"type": "count", "from": 0, "to": 99, "at": 13.4, "dur": 0.8, "x": 0.5, "y": 0.62, "size": 220, "color": "#FFFFFF"}]},
    {"start": 14.2, "end": TALK, "kind": "aroll"},
    {"start": TALK, "end": TALK + 3.0, "kind": "page", "bg": "ink"},          # end card (optional)
]

lockups = [
    {"start": 0.0, "end": 1.2, "x": 0.5, "y": 0.42, "size": 260, "before": "start@0.1|with@0.3", "hero": "one@0.5", "after": "~small@0.8|~win@1.0"},
    {"start": 1.2, "end": 3.0, **CHEST, "size": 280, "before": "every@1.3|single@1.6|day@1.9", "hero": "*matters.@2.3"},
    {"start": 3.0, "end": 5.6, "x": 0.5, "y": 0.28, "size": 250, "before": "it@3.1|compounds@3.4", "hero": "fast@4.0", "after": "*really.@4.6"},
    {"start": 5.6, "end": 8.6, "x": 0.5, "y": 0.28, "color": "ink", "size": 220, "before": "three@5.7|steps@5.9", "hero": "only@6.2", "after": "*three@6.6"},
    {"start": 9.6, "end": 11.0, **LEFT, "size": 280, "before": "at@9.7|least@9.9", "hero": "1%@10.2", "after": "~better@10.6"},
    {"start": 11.0, "end": 13.3, **CHEST, "size": 320, "hero": "99%@11.2", "after": "~stay@11.9|~average.@12.3"},
    {"start": 13.3, "end": 14.2, "x": 0.5, "y": 0.28, "size": 300, "before": "that's@13.4", "hero": "*it.@13.7"},
    {"start": 15.4, "end": TALK, **CHEST, "size": 320, "before": "go@15.5|be@15.7", "hero": "better@16.0", "after": "~today.@16.6"},
    # end card: the thesis in <= 6 words, tiny and centred
    {"start": TALK + 0.3, "end": TALK + 2.85, "x": 0.5, "y": 0.5, "size": 170,
     "before": f"one@{TALK+0.35:.2f}|small@{TALK+0.55:.2f}", "hero": f"*win@{TALK+0.85:.2f}", "after": f"daily.@{TALK+1.35:.2f}"},
]

sfx = [  # swell_hit lands 0.30 s after its `at`, so put `at` = hero word start - 0.30
    {"sfx": "swell_hit", "at": 0.2, "volume": 0.20},
    {"sfx": "swell_hit", "at": 3.7, "volume": 0.16},
    {"sfx": "boom", "at": TALK, "volume": 0.30},
]

edit = {"title": "My Short", "captions": "stack", "cssGrade": {"contrast": 1.08, "saturate": 1.0, "brightness": 1.0},
        "media": {}, "shots": shots, "lockups": lockups, "sfx": sfx}
(D / "edits_clean.json").write_text(json.dumps(edit, indent=1))
print("wrote edits_clean.json")
