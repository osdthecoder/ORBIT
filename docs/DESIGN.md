# OBSYRA ORBIT: Official visual identity

| Colour | Hex | Role |
|---|---|---|
| Deep Magenta | #C5155D | Buttons, active navigation indicator, selected states, progress, focus rings on inputs |
| Slate Blue | #243447 | Cards, panels, bottom navigation |
| Midnight Navy | #141D26 | App background and darkest surfaces (dominant) |
| Warm Ivory | #E2E2D2 | Text and key labels |

All colours live in `src/css/tokens.css`. Nothing else in the code uses a hex value.

Derived tints (mixes of the four colours): surface-2, border, border-strong, muted text, accent-soft, accent-hover, shadow base.

## Rules
- No yellow or gold. No heavy gradients.
- Magenta is for fills, bars and borders. It is not used for small text, because it has low contrast on navy (about 3.0:1) and on slate (about 2.2:1).
- Ivory text on navy is about 13:1 and on slate about 9.7:1. Ivory on magenta is about 4.4:1, used only for bold button labels.
- Sync states are shown by shape as well as colour: solid dot = Synced, hollow ring = Pending, magenta bar = Failed.
