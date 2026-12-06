# B-roll: set up, catalogue, pick

## Setting the folder
`PIPE set-broll "/path/to/folder"` (any depth; `.mov .mp4 .m4v .mkv .avi .webm`). `PIPE set-broll --none` = no B-roll. The folder is read-only to the editor. The setting lives in `studio.config.json` in the repo; the user can change it by just telling you.

## Cataloguing (so you can choose clips by meaning, not by file name)
1. `PIPE broll-check` lists clips that are not in `broll-library.md` yet (`NEW`) and rows whose file is gone (`MISSING`).
2. For each NEW clip: `PIPE broll-sheet "<relative path>"` writes an 8-frame contact sheet; **look at it**.
3. Append one row per clip to `broll-library.md` (in the repo root):

`| path | length | shows | fits (mood / sentence) | text space |`
`| Workout/lat-pulldown-gym-wide.MOV | 6.2s | man doing lat pulldowns, wide gym, steady | effort, discipline, "put in the work" | open wall upper left |`

- `path` is relative to the B-roll folder: it is also the `src` in `media`.
- "shows" = what is literally on screen. "fits" = the kind of sentence it suits. "text space" = where a lockup can sit.
- Note orientation problems (vertical clips get a blurred fill), shaky/bright frames (need `scrim`), and the best in-point if obvious.
- Never rename, move or edit the user's clips. If a catalogue is large (100+ clips), do it in batches of ~20 and keep going until `broll-check` says "in sync".

## Picking
- Match the **action or mood of the phrase**, not a keyword. A literal match ("gym" → gym clip) is the weakest choice if a more resonant clip exists.
- Steady, dark-to-mid, slow subjects hold white text best. Avoid frames with a face looking into camera (it competes with the speaker) and anything with readable brand names or other people's faces.
- 0.5–1.5 s each; the cut-in frame = the hero word's frame; one clip per video at most once.
- The first shot of the video can be an insert (a strong picture on frame 0) as long as the first caption lands within 0.3 s.
