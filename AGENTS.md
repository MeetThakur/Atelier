# AGENTS.md: context for the Atelier app

## What this is

"Atelier" is a private digital wardrobe built with Expo. Four tabs: Today, Closet, Looks, Diary. All data stays on the device. Read `PRODUCT.md` for product facts and `DESIGN.md` before changing any UI.

## Stack (do not drift)

- Expo SDK **57**, React Native **0.86**, React **19.2.3**, TypeScript ~6.0 strict, ESLint 9 with `eslint-config-expo`
- Reanimated 4 + Worklets, Gesture Handler 2, Skia, expo-image, react-native-svg
- Node.js >= 22.13
- Contains native code (`modules/cutout`), so **Expo Go does not work**. Use a debug build.

## Commands

```sh
npx expo run:android         # build and run
npx tsc --noEmit             # typecheck after every change
npm run lint
npx expo-doctor
node scripts/make-icons.mjs  # redraw assets/*.png
npx expo install <pkg>       # always install RN/Expo packages this way
```

## Layout

```
App.tsx              providers, tab state, which overlay is open
modules/cutout/      local Expo module: lifts a garment off its background
                     (ML Kit subject segmentation on Android, Vision on iOS 17+)
src/
  theme.tsx          neutral palettes, fonts, theme mode
  store/atelier.tsx  useAtelier(): items, categories, looks, logs, palettes and every mutation
  lib/oklch.ts       OKLab / OKLCH conversion
  lib/palette.ts     samples a garment's colours (28px PNG, k-means), colour names
  lib/tones.ts       tonesFrom(hex, dark): stage, tile and ink colours for one garment
  lib/outfits.ts     arrange() lays items out head to toe; bounds(), leadColor(), suggestOutfit()
  lib/roles.ts       maps any category name to top / bottom / full / shoes / extra (last noun wins: "Dress shirts" is a top)
  lib/paths.ts       closet folder, and rebase() for photo paths saved under an old app folder
  lib/files.ts       preparePhoto(), storeImage(), deleteStoredImage()
  lib/storage.ts     AsyncStorage reads and writes, backup import and export
  ui/                Type, Icon, Button, Press, Sheet, Stage, Garment, LookFlat, Flag, TabBar, Toast, AlertHost
                     useToday (day key that follows midnight and app resume), covered (hides content behind overlays from screen readers)
  screens/           TodayScreen + Mixer, ClosetScreen, LooksScreen, DiaryScreen, Welcome
  overlays/          PieceDetail, AddPieces, Board, LookDetail, LogDay, Settings
```

## Gotchas

- Storage keys and shapes in `constants.ts` / `types.ts` hold real user data. Only add optional fields. `rotation` on look pieces is optional for this reason.
- `.gitignore` anchors `/android/` and `/ios/`. Without the leading slash it would drop `modules/cutout/android` from CI.
- Picked photo URIs are temporary. Always go through `preparePhoto` then `storeImage`.
- Removing a piece is undoable: the photo file is deleted only when the toast expires (`onExpire`). Showing a toast expires the previous one, so call `dismissToast()` **before** a change that removes a piece, look or photo. Otherwise the old toast can delete a file that Undo still needs.
- Day keys are local dates (`lib/dates.ts`). Never use `toISOString()` for them. In components use `useToday()`, not `todayKey()`, or the screen goes stale overnight.
- Photo paths are saved in full, but `lib/storage.ts` rebases them on load, because iOS can move the app folder in an update.
- `liftGarment` returns `{ missing: 'model' }` while Play services is still downloading ML Kit. Never tell the user their photo is at fault in that case.
- Saved looks store positions for a 145x180 base piece in `x`, `y`, `scale`. Render them with `LookFlat`, which fits their bounding box.
- Overlays are absolute views, not RN `Modal`s, so the hero transition can cross screens. Each registers `useBack`. Spread `covered(open)` on whatever sits behind one, because `accessibilityViewIsModal` only works on iOS. Render a `Sheet` from `App.tsx` or inside an overlay, never inside a tab screen, or the tab bar sits on top of it.
- Garment shadows use `filter: dropShadow` on Android and layer shadows on iOS. Use them only on stages, not in long grids.
- Shared values: use `.get()` / `.set()`, and `scheduleOnRN` from `react-native-worklets`.
- First launch is empty on purpose. Never add sample clothes.
- Never call `Alert.alert`; use `showAlert` from `ui/AlertHost`. Prefer `showToast` with Undo over a confirm dialog.

## Conventions

- Text goes through `<Type variant>`. Colours come from `useTheme()` or `tonesFrom()`. No hex values in screens.
- Copy is short, plain British English ("Favourites", "Colour").
- Every pressable has an accessibility label, and touch targets are at least 44pt.
- No comments in code unless asked.
