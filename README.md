<p align="center">
  <img src="docs/images/icon.png" width="88" alt="Atelier icon">
</p>

<h1 align="center">Atelier</h1>

<p align="center">
  A private digital wardrobe for Android and iOS.<br>
  Photograph your clothes, swipe to put outfits together, and see what you actually wear.
</p>

<p align="center">
  <img src="docs/images/today.png" width="820" alt="The Today screen with three different outfits. The background is green, yellow or blue to suit the clothes.">
</p>

The interface is neutral. All of its colour comes from your clothes, so the room changes with the outfit.

## What it does

<table>
  <tr>
    <td align="center" width="33%"><img src="docs/images/closet.png" width="250" alt="Closet screen: a grid of clothes under a strip of their colours"></td>
    <td align="center" width="33%"><img src="docs/images/looks.png" width="250" alt="Looks screen: saved outfits, each on its own coloured background"></td>
    <td align="center" width="33%"><img src="docs/images/diary.png" width="250" alt="Diary screen: a month of small shirts striped with the colours worn each day"></td>
  </tr>
  <tr>
    <td valign="top"><b>Closet</b><br>Everything you own. Tap a colour to filter, search for "blue shirt", or sort by what you wear least.</td>
    <td valign="top"><b>Looks</b><br>Saved outfits, laid out like a lookbook. Arrange new ones on the board, then wear, edit or share them.</td>
    <td valign="top"><b>Diary</b><br>Each day is a small shirt striped with the colours you wore.</td>
  </tr>
  <tr>
    <td align="center"><img src="docs/images/piece.png" width="250" alt="A cobalt shirt dress with its details and the pieces it is often worn with"></td>
    <td align="center"><img src="docs/images/log.png" width="250" alt="Logging a day by tapping the pieces that were worn"></td>
    <td align="center"><img src="docs/images/dark.png" width="250" alt="Looks screen in dark mode"></td>
  </tr>
  <tr>
    <td valign="top"><b>Each piece</b><br>How often you wear it, when you last did, and what you wear it with.</td>
    <td valign="top"><b>Log a day</b><br>Tap a saved look, or pick the pieces you wore.</td>
    <td valign="top"><b>Dark mode</b><br>Follows your phone, or set it yourself.</td>
  </tr>
</table>

- **Today**: swipe tops, bottoms and shoes separately until it works, then tap *Wear this today*. *Change outfit* starts from what you have on.
- **Adding clothes**: pick up to 20 photos at once. Each garment is lifted off its background on the phone, and one tap files it.
- **Your own categories**: add them in Settings. Atelier works out where they sit in an outfit, so "Dress shirts" go with tops and "Dress shoes" with shoes.
- **Undo**: removing a piece, deleting a look, clearing today or wearing a different look can be undone for a few seconds.

The clothes in these pictures are samples. The app starts empty.

## Better photos

The app removes the background, but it doesn't smooth creases or fix bad light. For a catalogue look, run your photo through an image AI first. There is a ready-made prompt in [docs/photo-prompt.md](docs/photo-prompt.md).

## Install on Android

Every push builds an ARM64 APK through GitHub Actions.

1. Open the latest **Build Android APK** run in the [Actions tab](../../actions/workflows/build-apk.yml) while signed in to GitHub.
2. Download `atelier-release-…` under **Artifacts**. Builds are kept for 30 days.
3. Unzip it, copy the APK to your phone and open it.

## Run it from source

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

Built with Expo, React Native, Reanimated and Skia.

## Privacy and backups

Photos, looks and diary are stored only on the phone, with no account or server. Background removal runs on the device: Google ML Kit on Android and Apple Vision on iOS 17 or later. On Android, Google Play services downloads the model once, and ML Kit may send Google anonymous usage metrics. It does not send photos.

Because of that download, a new Android install needs to be online the first time you add clothes. If the model isn't ready, the photo is added as it is, and *Settings → Clean up photos* removes the background later.

**Backups don't include photos.** *Settings → Save a backup* saves names, looks and diary to a file. Uninstalling the app deletes your photos, so keep the originals.

## More

[DESIGN.md](DESIGN.md) has the design rules and [PRODUCT.md](PRODUCT.md) has the product facts.
