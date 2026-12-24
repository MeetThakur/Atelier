# Atelier

A private digital wardrobe for Android and iOS. Photograph your clothes, swipe to put outfits together, keep the ones that work, and see what you actually wear. Everything stays on your phone.

## What it does

- **Today**: swipe tops, bottoms and shoes separately until it works, then tap *Wear this today*. The room takes the colour of the outfit.
- **Closet**: everything you own. Filter by tapping a colour, search for "blue shirt", sort by colour or by what you wear least.
- **Looks**: saved outfits, laid out like a lookbook. Arrange new ones freely on the board, then wear, edit or share them.
- **Diary**: each day is a small shirt striped with the colours you wore, plus your most worn pieces and the ones still waiting.
- **Adding clothes**: pick up to 20 photos at once. Each garment is lifted off its background on the device, and one tap files it.

## Run it

Requires Node.js 22.13 or newer, and Android Studio or Xcode. The app contains native code, so it does not run in Expo Go.

```sh
npm install
npx expo run:android   # or run:ios
```

If your npm blocks install scripts, run `npm install-scripts approve @shopify/react-native-skia` first.

| Command | What it does |
|---|---|
| `npx tsc --noEmit` | Typecheck |
| `npm run lint` | Lint |
| `node scripts/make-icons.mjs` | Redraw the icon and splash image |

Every push builds an installable ARM64 APK through GitHub Actions.

## Privacy

Photos, looks and diary are stored only on the phone, with no account or server. Background removal runs on the device: Google ML Kit on Android and Apple Vision on iOS 17 or later. On Android, Google Play services downloads the model once, and ML Kit may send Google anonymous usage metrics. It does not send photos.

Design rules are in [DESIGN.md](DESIGN.md) and product facts in [PRODUCT.md](PRODUCT.md).
