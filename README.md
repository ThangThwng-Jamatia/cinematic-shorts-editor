# Cinematic Shorts Editor

**Drop in a raw talking-head clip. Get back a finished, captioned short.**
A Claude Code skill and a local render engine. Claude cuts your pauses and retakes, writes animated captions word by word, hides every moment you look away from the camera, and adds B-roll from **your own** library. If you have no B-roll, it uses clean motion-graphic pages instead.

![Caption and motion-graphic pages made by the editor](docs/preview.jpg)

## What it does

| Step | What happens |
|---|---|
| Cut | Pauses over 0.3 s, "um/uh" and repeated takes are removed. The audio is levelled to -14 LUFS. |
| Captions | "Stack" captions: tight lowercase grotesk lines, one big hero word per phrase, a serif-italic accent word, dimmed tails and fading chest heroes. Every spoken word appears on its exact frame. |
| Eye contact | Claude reviews the cut frame by frame. Wherever you look away from the camera, your face is covered. |
| B-roll (if you set a folder) | Claude catalogues your clips once, then cuts the right one in on the key word, with a consistent colour grade. |
| No B-roll? | Background pages (ink / paper / cobalt) with big type, plus thin-line motion graphics that draw the sentence: steps, numbers, lists, comparisons, cycles, charts. |
| Finish | A thesis end card, subtle sound hits (synthesised, royalty-free), a 1080p render and a loudness master. |

Claude always shows you the edit plan first (beat by beat) and waits for your "go" before it renders.

## Requirements
- [Claude Code](https://claude.com/claude-code)
- macOS or Linux (Windows: use WSL2)
- **ffmpeg**, **Python 3.9+**, **Node.js 18+**, **OpenAI Whisper** (`pip install openai-whisper`)
- About 2 GB of free disk space and 8 GB of RAM. An Apple-silicon Mac renders a 30 s short in a few minutes.

## Install (5 minutes)
```bash
git clone <this repo> cinematic-shorts-editor
cd cinematic-shorts-editor
./install.sh                     # installs the skill for your user (~/.claude/skills)
# or: ./install.sh --project ~/Videos   (only inside one workspace)
```
The installer checks your tools, installs the render engine, generates the sound effects, installs the skill and runs a health check. Run it again after you pull an update.

## Set up your B-roll (one question)
The first time you ask for an edit, Claude asks:

> Do you have a B-roll folder I should cut to?

- **Give it a path** (any folder, any sub-folders). Claude makes a contact sheet of each clip, looks at it, and writes a private catalogue (`broll-library.md`) so it can pick clips by meaning. Your files are never moved, renamed or changed.
- **Say "none"** and every edit uses captions, background pages and motion graphics instead.

To change it later, just tell Claude: *"my B-roll is in ~/Footage/B-roll"*, or *"no B-roll"*. When you add new clips, say *"I added B-roll"* and Claude catalogues them.

## Use it
In Claude Code, from any folder:
```
edit ~/Desktop/raw/my-take.mov
```
Claude transcribes the clip, cuts it, reviews your eye contact and shows you the plan. Reply **go** (or ask for changes) and it renders to `output/<title>.mp4`.

Things you can ask for: *"make the hook 'nobody tells you this'"*, *"no end card"*, *"more B-roll"*, *"keep it under 25 seconds"*, *"use the cool grade"*, *"add a counter for the 3 tips"*.

## Good to know
- **Output is 16:9, 1920×1080, 30 fps.** Reframe it to 9:16 in your phone or desktop editor if you post vertically.
- **No music is added** unless you ask. You can drop your own `.wav` sound effects into `engine/public/sfx/`.
- **Everything runs on your machine.** Your clips are not uploaded anywhere. Fonts are fetched from Google Fonts at render time.
- Transcription is tuned for English (`small.en`). For other languages, set `"whisperModel": "small"` in `studio.config.json`.

## Troubleshooting
| Problem | Fix |
|---|---|
| `doctor` shows FAIL | It prints the fix on the same line. Install that tool and run `./install.sh` again. |
| Render crashes with `Target closed` / `icudtl.dat` (macOS) | Render with `CSE_CHROME_MODE=chrome-for-testing`. Claude knows this switch. |
| The Mac gets hot, or fonts time out | Set `CSE_CONCURRENCY=2`. |
| No hardware video encoder (Linux) | It falls back to x264 automatically. Force it with `CSE_SOFTWARE_ENCODE=1`. |
| Claude can't run the render inside its sandbox | Ask Claude for the `--dry` command and paste it into your own terminal. |

## What's inside
```
skill/cinematic-shorts-editor/   the Claude Code skill (SKILL.md + references: captions, schema, graphics, B-roll)
engine/                          the Remotion composition (src/Clean.tsx) + pipeline (scripts/pipeline.py)
examples/                        edit templates: with B-roll / without B-roll
install.sh                       installer
```
Pipeline commands (Claude runs them for you): `doctor · where · set-broll · broll-check · broll-sheet · prep · cut · words · gaze · clean · still · render · master`.

## Licence
Single-user licence. The videos you make are 100 % yours. See `LICENSE` and `THIRD_PARTY.md`: Remotion has its own licence, which is free for individuals and teams of up to 3 people.
