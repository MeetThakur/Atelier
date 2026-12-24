# Atelier design system

**Colour comes from the clothes.** The interface is black, white and grey. Every other colour on screen is sampled from a garment the person owns.

## Rules

1. **Clothes are square, actions are round.** Garment tiles have no radius, border or shadow box. Everything you press is a pill or a circle.
2. **The stage takes the garment's hue.** `tonesFrom(hex, dark)` turns a sampled colour into a full set: `stage`, `tile`, `ink`, `ink2`, `veil`, `shape`. Never hand-pick a tint.
3. **Text on a stage uses that stage's `ink` and `ink2`**, never plain grey.
4. **One primary action per screen**, solid ink. Supporting actions are soft or veil.
5. **Words before icons.** Tabs are words. An icon stands alone only when it is universal (close, search, undo).

## Type

Instrument Sans, one family in two widths, cut to static files in `assets/fonts` (OFL).

| Role | Face | Size |
|---|---|---|
| hero | Condensed SemiBold | 64/62 |
| display | Condensed SemiBold | 46/47 |
| title | Condensed SemiBold | 32/35 |
| heading | Condensed SemiBold | 24/28 |
| body | Regular | 16/23 |
| label | SemiBold | 15/20 |
| small | Medium | 13/18 |

Use `<Type variant>`; do not set font sizes in screens.

## Signature pieces

- **Stage** (`src/ui/Stage.tsx`): a Skia shader. When the colour changes, the new one soaks outward like dye from the garment that changed.
- **Mixer** (`src/screens/Mixer.tsx`): tops, bottoms and shoes as separate snapping rows. Neighbours peek in at the sides to show the row can be swiped.
- **Flag** (`src/ui/Flag.tsx`): a small shirt striped with the colours worn that day. It is the diary cell, the week strip and the app icon.
- **Spectrum** (Closet): the wardrobe's colours in proportion. Each band is a filter.

## Motion

Exponential ease-out, 180 to 460 ms; the dye runs 950 ms. Motion shows where something came from or what changed. All of it respects the system reduce-motion setting.

## Voice

Short, plain, calm. Name the action. Errors say what happened and what to do next.
