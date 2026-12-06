# Third-party software

This repo contains **no** third-party binaries, fonts, footage, music or sound samples. It uses, at your install time:

| Component | Used for | Licence / note |
|---|---|---|
| [Remotion](https://www.remotion.dev) | draws captions, pages and graphics, renders the video | Free for individuals and companies of up to 3 people; larger companies need a paid Remotion company licence. Read https://www.remotion.dev/license before using this commercially in a company. |
| ffmpeg | cutting, grading, loudness | LGPL/GPL; installed by you, not bundled |
| OpenAI Whisper | word-level transcript | MIT; installed by you, not bundled |
| Inter Tight, Instrument Serif | the two caption fonts | SIL Open Font License 1.1; fetched at render time through `@remotion/google-fonts` |
| React, TypeScript, esbuild | build tooling | MIT, installed by `npm install` |

The starter sound effects are synthesised by ffmpeg from the formulas in `engine/scripts/make_sfx.sh` when you install; nothing is sampled.
