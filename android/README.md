# Half Onion for Android

The Android app is a thin wrapper (a Trusted Web Activity) around the website.
It opens the site full screen in Chrome, so every website update reaches the
app too, with no new store release. The project is made with Google's
[Bubblewrap](https://github.com/GoogleChromeLabs/bubblewrap) tool from
`twa-manifest.json`.

**Status:** prepared, not built. It has not been built or tested, because the
build environment has no Android tools. Nothing here needs a Google Play account
until the upload step.

## Before building

- The website must be live first (see `AI/PLANS/RELEASE_CHECKLIST.md`). This
  file assumes the Cloudflare Pages address `half-onion.pages.dev`. If the site
  ends up at another address, change `host`, `iconUrl`, `maskableIconUrl` and
  `webManifestUrl`.
- `packageId` (`dev.pages.half_onion.twa`) is the app's permanent id on Google
  Play. It can be changed freely until the first upload, never after.

## Build (on a computer with Node.js and Java)

```sh
npm install -g @bubblewrap/cli
cd android
bubblewrap update      # makes the Android project from twa-manifest.json
bubblewrap build       # makes the signed app bundle (app-release-bundle.aab)
```

The first run offers to download the Android tools and asks for a password for
a new upload key, saved as `half-onion-upload.keystore`. Keep that file and
password safe and private (a password manager plus a backup). It is ignored by
Git and must never be committed.

## Link the app to the website

Chrome only shows the app without a browser bar if the website vouches for it:

1. In Play Console, open the app, then **Test and release → App integrity →
   App signing**, and copy the **SHA-256 certificate fingerprint**.
2. Copy `assetlinks.template.json` to `app/public/.well-known/assetlinks.json`
   and put that fingerprint in place of the placeholder.
3. Merge that change so the website serves
   `https://half-onion.pages.dev/.well-known/assetlinks.json`.

## Store listing

Text for the Google Play listing is in `store-listing.md`.
