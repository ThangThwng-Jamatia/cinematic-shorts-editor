# `edits_clean.json` schema

Written by your `make_edits.py`; turned into `clean_plan.json` by `PIPE clean`. Times are seconds on the **cut** timeline. Anywhere a time is allowed you may also write a word token: `"w12"` = start of word 12, `"e12"` = end of word 12, `"w12+0.2"` / `"e12-0.1"` = offsets (word numbers from `PIPE words`).

```jsonc
{
  "title": "My Short",                 // output file name
  "captions": "stack",
  "grade": "moody",                    // default grade for media: moody | cool | warm | bw | duotone | ui | none
  "cssGrade": {"contrast": 1.08, "saturate": 1.0, "brightness": 1.0},   // live grade on the footage
  "media":   { ... },                  // B-roll clips / stills used by shots (empty in no-B-roll mode)
  "shots":   [ ... ],                  // the picture track, no gaps, no overlaps
  "lockups": [ ... ],                  // the captions
  "sfx":     [ ... ],                  // sound effects
  "tags":    [], "badges": [], "counter": null   // optional extras (below)
}
```

## media
```jsonc
"gym": {"src": "Workout/lat-pulldown.MOV",   // path relative to your B-roll folder (or absolute, or relative to the job folder)
        "kind": "video",                      // "video" | "image" (image = a still pulled from `in`)
        "in": 1.5,                            // source in-point, seconds
        "dur": 1.3,                           // seconds used, must be >= the shot that shows it
        "speed": 0.5,                         // optional: < 1 = slow motion (dur stays in OUTPUT seconds)
        "grade": "moody",                     // optional, overrides the default
        "fit": "native"}                      // optional: keep the aspect ratio (for framed cards) instead of filling 16:9
```
The original is never touched: a graded copy is written to `jobs/<slug>/clean/`. A different aspect ratio is filled with a blurred copy of itself.

## shots
```jsonc
{"start": 0, "end": 1.2, "kind": "aroll"}                        // the talking head (picture + voice)
{"start": 1.2, "end": 3.0, "kind": "aroll", "zoom": 1.08, "fx": 0.5, "fy": 0.35}   // punch-in around a focus point
{"start": 3.0, "end": 4.5, "kind": "video", "media": "gym"}      // a B-roll insert
{"start": 4.5, "end": 6.0, "kind": "image", "media": "still1"}   // a still, slow push-in
{"start": 6.0, "end": 8.0, "kind": "page", "bg": "blue", "graphics": [ ... ]}   // a page + motion graphics
```
Optional on any shot: `push: [1, 1.06]` (scale over the shot), `bw`, `flat` (no vignette), `blur: {from, to, at, dur}` (de-blur ramp), `glow: {x, y, r, o}` (page glow).
`bg`: `ink` (#14161C) · `paper` (#FCF9FC) · `blue` (#0336EF) · `split` (paper | blue).
The A-roll's voice plays under **every** shot, so inserts and pages never cut the audio.
Shots must tile the timeline: each `start` = the previous `end` (a >0.02 s gap prints `WARN`). The video ends at the last shot's `end`.

## lockups
```jsonc
{"start": 11.0, "end": 13.3, "x": 0.5, "y": 0.8, "fade": true, "size": 320,
 "before": "to@0|become@1", "hero": "99%@45", "after": "~of@47|~people@49",
 "align": "center", "color": "white", "heroColor": "white", "scrim": false}
```
`x`,`y` = anchor as fractions of the frame (the stack is centred on it vertically; `align` sets its horizontal alignment). `size` = hero px at 1080 (small words are derived). See `captions.md`.

## sfx
`{"sfx": "swell_hit", "at": 3.7, "volume": 0.2}` — names in `engine/public/sfx/`: `swell_hit` (hit lands 0.30 s after `at`), `boom`, `impact`, `whoosh`, `pop`, `click`, `ding`, `riser`. Add your own `.wav` there and use its file name. `at` may be a word token.

## optional extras
- `tags`: small corner pill, `[{"start": 1, "end": 4, "text": "SPONSORED"}]`
- `badges`: an image overlay (QR card, logo): `[{"start", "end", "src": "jobs/<slug>/qr.png", "x": 0.8, "y": 0.5, "w": 0.2}]`
- `counter`: list counter "03 / 7": `{"start", "end", "y": 0.14, "total": 7, "items": [{"n": 1, "at": 2.0}, ...]}`

## graphics (inside a page or any shot): see `motion-graphics.md`
