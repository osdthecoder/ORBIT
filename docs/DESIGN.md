# OBSYRA ORBIT: Official visual identity

| Colour | Hex | Used for |
|---|---|---|
| Deep Navy | #0D1B2A | App background |
| Dark Slate | #1B263B | Cards, panels, bottom navigation |
| Steel Blue | #415A77 | Primary buttons, selected chips and days, the emblem core |
| Muted Sage | #778D7A | Progress bars, completed checks, Synced state, positive states |
| Warm Sand | #D4C4A8 | Subtle borders, focus rings, today marker, attention (overdue, Failed) |
| Soft Ivory | #F4F1DE | Text and icons |

All colours live in `src/css/tokens.css`. Nothing else in the code uses a hex value (the one exception is the `theme-color` meta tag in `index.html`, which needs a literal). Feature files use role tokens such as `--primary`, `--positive`, `--warn`.

Tints mixed from the palette: raised surface (`--surface-2`), borders (`--border`, `--border-strong`), muted text, selected background (`--primary-soft`).

## Contrast (WCAG ratios)
- Ivory on navy 15.3:1, on slate 13.3:1, on steel 6.3:1 (button labels)
- Muted text on navy 8.3:1, on slate 7.2:1
- Sand on navy 10.2:1, on slate 8.8:1
- Sage on navy 4.9:1, on slate 4.2:1. Sage is used for fills, bars and marks, not for small text on slate.

## Rules
- No magenta, yellow or gold. No neon, no heavy gradients, no blur or filter effects.
- Status is shown by shape as well as colour: Synced = solid sage dot, Pending = hollow ring, Failed = sand border with a bar. Calendar dots: event = solid sand, task due = hollow, done = solid sage.
- Primary buttons are Steel Blue with a Sand edge. This is a design choice: change `--primary` in tokens.css to restyle every primary action at once.

## Orbital animation ("Living Orbital System")
A still core emblem, up to three tilted orbits with nodes travelling at different speeds and directions (22 s clockwise, 30 s counter-clockwise, 13 s clockwise), fading light trails behind the nodes, and a slow breathing glow. Variants: full (splash), mini (Home, sign-in, onboarding), loader (loading states). Only `transform`, `opacity` and `scale` animate; there is no blur or filter. Animations pause when the app is in the background. With reduced motion the animation stops and the nodes rest at fixed positions, so a still composition remains.
