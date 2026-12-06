# Stack captions: the only caption system

Tight lowercase grotesk stacks, one big hero word per phrase, a thin serif-italic accent, dimmed tails. No boxes, strokes, glows, caps, bold or third fonts. Every spoken word is shown.

## 1. Type
| Role | Font | Size | Style |
|---|---|---|---|
| small words (`before` / `after` / running line) | Inter Tight 500 | ≈ 0.06 H (lockup `size` × 0.33; running lines × 0.42) | lowercase as spoken, tracking −0.055 em, line-height 0.8 |
| hero (1 per lockup) | Inter Tight 500 | 0.15–0.30 H (`size` 160–320 px @ 1080) | lowercase, tracking −0.075 em, letters almost touching; digits and % welcome ("99%", "15.", "2026") |
| accent (≈ 1 per 4–6 s) | Instrument Serif italic | 1.1× hero / 1.4× small | the emotional word: *simple, enjoy, stories, comfort, lean* |

- Colour: pure white on footage and dark pages (a faint drop shadow is added automatically); ink on paper pages. `color: "ink"` for light pages.
- **Dim:** secondary / tail words at ~40 % → prefix `~` (`"~than|~most"`).
- **Fade:** chest heroes fade to transparent at the bottom → `fade: true`.
- Words **append on their spoken frame** (small words blur-in over 4 frames; the hero blurs in and settles from 1.06× over 7 frames). Each lockup fades out over its last 4 frames.

## 2. Lockup shapes
- `before` (small) sits directly on top of the hero, overlapping its ascenders; `after` tucks under the hero's right half.
- **Running line** (no hero): ≤ 6 words, one line; used between heroes.
- One hero per lockup; ≤ 6 small words; a new lockup per phrase (lockups replace each other, never stack).
- Hero = the word the sentence turns on (a number, a verb, the claim), not a filler word.
- Every word of the transcript appears in some lockup. `PIPE clean` lists the ones you missed.

## 3. Placement (16:9 talking head, face centred)
| Where | Use | Anchor |
|---|---|---|
| beside the head, at eye level | short stacks (≤ 3 small words + hero) | left: `x 0.34, align "right", y 0.30` · right: `x 0.66, align "left", y 0.30` |
| chest, centred | payoff heroes (big, fading) and running lines > 4 words | hero `x 0.5, y 0.8, fade true` · running line `x 0.5, y 0.84` |
| on B-roll | any lockup | the clip's open sky / wall / table; `scrim: true` on bright or busy frames |
| on pages | quiet or abstract beats | `x 0.5`, `y 0.28–0.45`; ink text on paper, white on ink/blue |

- Check the widest line: the whole stack stays inside **x 0.10–0.88** and never touches the eyes or mouth.
- No text in the corners. Nothing in the outer 8 %.
- Calm / serious videos: one tiny word at a time, centred at the chest, no heroes.

## 4. Tokens (in `edits_clean.json`)
`"text@N"` = word N of `PIPE words` (its spoken frame) · `"text@12.3"` = at 12.3 s · `*text@N` = serif italic · `~text@N` = dimmed. Lists are `"a@1|b@2|c@3"`. Keys: `x y align size fade scrim color heroColor before hero after start end`.
