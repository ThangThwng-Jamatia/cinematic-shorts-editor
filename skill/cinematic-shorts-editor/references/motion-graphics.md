# Motion graphics: a thin-line editorial toolkit

Put a graphic on a `page` shot (or over footage). All graphics draw themselves on `at`; times accept seconds or word tokens (`"w12"`). Colours follow the page: `tone: "light"` (ink on paper) or `"dark"` (white on ink/blue). Keep one idea per graphic and never put one over the speaker's face.

## When to reach for which
| The sentence is about… | Use |
|---|---|
| steps / a process in order | `timeline` (3–4 steps), `cycle` (a loop), `tracker` (n of N) |
| one number / a result | `count` (counts up), `ring` (fills), `meter` (battery-style level) |
| comparing two things | `split` (two words either side of a line), `balance` (seesaw with chips), `bars` (grouped bars), `strip` (a bar broken into segments) |
| a list of items | `list` (rows appear; can strike through / tick), `pills` (icon chips), `tiles` (numbered cards) |
| "everything revolves around you / these factors" | `orbit` (ring of dots with a centre) |
| a myth to bust / a verdict | `stamp` |
| a search / question | `search` (query bar + result rows) |
| decay, growth, compounding | `curve` |
| "so many people…" | `dots` (n dots fly into a layout) |
| a pointer on the frame | `dot` |

## Fields (all `at*` fields accept word tokens)
```jsonc
{"type": "timeline", "y": 0.62, "at": 5.8, "steps": [{"top": "STEP 1", "label": "pick one", "at": 6.2}, ...]}
{"type": "orbit",    "x": 0.5, "y": 0.62, "r": 150, "at": 3.2, "linesAt": 4.0, "label": "the rule", "labelAt": 4.6}
{"type": "split",    "at": 2.0, "left": "before@2.2", "right": "after@2.6", "mid": "vs@2.4"}   // words are caption tokens
{"type": "count",    "from": 0, "to": 99, "at": 13.4, "dur": 0.8, "x": 0.5, "y": 0.62, "size": 220, "fmt": "int|money|clock", "color": "#FFFFFF"}
{"type": "ring",     "x": 0.5, "y": 0.5, "r": 170, "at": 1.0, "fillAt": 1.6, "tone": "dark"}
{"type": "meter",    "at": 1.0, "label": "energy", "keys": [{"at": 1.3, "v": 0.9}, {"at": 2.0, "v": 0.2}], "note": "optional caption"}
{"type": "bars",     "at": 1.0, "max": 100, "unit": "%", "groups": [{"label": "before", "bars": [{"v": 30, "label": "you", "at": 1.3}]}, {"label": "after", "bars": [{"v": 85, "label": "you", "at": 1.7, "hi": true}]}]}
{"type": "strip",    "at": 1.0, "segs": [{"t": "sleep", "frac": 0.33, "at": 1.2}, {"t": "work", "frac": 0.4, "at": 1.5, "hi": true}, {"t": "rest", "frac": 0.27, "at": 1.8}]}
{"type": "balance",  "at": 1.0, "lhs": {"label": "in", "items": [{"t": "food", "at": 1.3, "icon": "plate"}]}, "rhs": {"label": "out", "items": [{"t": "gym", "at": 1.5}]}, "tilt": [{"at": 1.8, "deg": 8}]}   // + deg = right side goes down
{"type": "list",     "items": [{"t": "wake up", "at": 1.2}, {"t": "scroll", "at": 1.5, "strike": 2.2}, {"t": "build", "at": 1.8, "done": 2.4}], "x": 0.5, "y": 0.45, "size": 90}
{"type": "pills",    "items": [{"t": "sleep", "at": 1.2, "icon": "moon", "sub": "8 h"}, {"t": "lift", "at": 1.5}], "x": 0.5, "y": 0.45, "size": 44, "dir": "col|row"}
{"type": "tiles",    "at": 1.0, "items": [{"t": "01 focus", "at": 1.2}, {"t": "02 sleep", "at": 1.4}], "cols": 2}
{"type": "cycle",    "at": 1.0, "nodes": [{"t": "trigger", "at": 1.2}, {"t": "routine", "at": 1.5}, {"t": "reward", "at": 1.8}]}
{"type": "tracker",  "idx": 3, "n": 7, "at": 1.0}                   // 7 dots, the 3rd lit
{"type": "stamp",    "t": "MYTH", "at": 1.2, "x": 0.5, "y": 0.5, "size": 200, "rot": -8, "color": "red|blue|white"}
{"type": "search",   "at": 1.0, "query": "how to focus", "x": 0.5, "y": 0.4, "rows": [{"t": "result", "at": 1.5}]}
{"type": "curve",    "at": 1.0, "markAt": 2.0, "labels": ["now", "later"]}
{"type": "dots",     "at": 1.0, "dur": 1.0, "n": 30, "x0": 0.2, "y0": 0.4, "x1": 0.8, "y1": 0.7}
{"type": "dot",      "x": 0.5, "y": 0.5, "at": 1.0, "r": 16}
```
Pill / chip icons: `camera search barcode check pencil gift link clock x spark bolt plate heart pulse gut run dumbbell flame moon pill scale brain walk`.
Also available when you have media: `card` (a tilted photo/clip card with a label), `phone` (a phone frame playing a clip/still), `flip` (a flipping stack of stills), `reel`, `paper` (a study/article card with a stamp). They take `media: "<name>"` (or `medias: [...]`) from the `media` block.

## Taste rules
- A graphic should **draw the sentence**: if the line is "three steps", draw three steps. Never decorate.
- The caption lockup for that line goes above it (`y ≈ 0.28`), the graphic below (`y ≈ 0.55–0.7`). Never overlap them.
- Max 4 items in any list/timeline/cycle; 12 words total on a page.
- Draw on the spoken word: the item's `at` = the frame the speaker says it.
- Alternate page colours (ink → blue → paper); don't use the same page twice in a row.
