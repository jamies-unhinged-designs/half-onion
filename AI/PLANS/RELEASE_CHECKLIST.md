# Release checklist

The plan J agreed on 11 December 2026: free to run and low maintenance.

- **Code:** public on J's open-source GitHub account, Jamie's Unhinged Designs.
- **Website:** Cloudflare Pages on J's existing Cloudflare account (free). It
  rebuilds by itself each time a change is merged.
- **Android:** a Google Play app that wraps the website, so one update covers
  both. Next year at the earliest: Google's one-off $25 fee is not affordable now.
- **Not doing:** Apple App Store, any paid service, household sync (stays off).

Nothing below has been bought, signed up for or published by Claude.

## Done on the branch

- [x] Offline web app under the size budget (`npm run build -w app`).
- [x] Reproducible builds, checked in CI (`npm run repro -w app`).
- [x] Content Security Policy in the page and as a hosting header (`app/scripts/csp.ts`).
- [x] Colour contrast meets WCAG AA in light and dark.
- [x] Licence: MIT (`LICENSE`); other people's data and its terms in `NOTICE.md`.
- [x] Charter: free, no ads, no tracking (`CHARTER.md`).
- [x] Privacy policy page at `/privacy.html`, linked from More (`app/public/privacy.html`).
- [x] Cloudflare Pages setup: `.node-version` (Node 22.23.4, Cloudflare's current default), and `_headers` written at build time.
- [x] FoodKeeper terms: CC0 1.0 on the data.gov listing, so fine to use outside
      the US. UK figures credited under the Open Government Licence v3.0.
- [x] Android wrapper prepared, not built (`android/`).
- [x] Google Play listing text (`android/store-listing.md`).
- [x] Household sync built and switched off (`AI/PLANS/SYNC_THREAT_MODEL.md`).

## J's steps, in order

### 1. Merge and move the code (free)

1. Merge PR #1 into `main`.
2. Move the repository to the Jamie's Unhinged Designs account: on GitHub,
   **Settings → General → Danger Zone → Transfer ownership**.
3. Make it public there: **Settings → General → Danger Zone → Change visibility**.
4. Add a contact address to `app/public/privacy.html` (where it says CONTACT)
   and to `android/store-listing.md`. A GitHub issues link works if you'd
   rather not show an email.

### 2. Put the website online with Cloudflare Pages (free)

1. In the Cloudflare dashboard, open **Workers & Pages**, choose **Create
   application**, follow the link to Pages, and choose **Import an existing Git
   repository**. Connect GitHub if asked.
2. Pick the `half-onion` repository and choose **Begin setup**. Name the project
   `half-onion`, so the address is `https://half-onion.pages.dev` (the Android
   files assume this; if Cloudflare gives a different address, tell Claude).
3. Settings:
   - Production branch: `main`
   - Framework preset: None
   - Build command: `npm run build -w app`
   - Build output directory: `app/dist`
   - Root directory: leave empty
4. **Save and Deploy.** From then on, every merge to `main` updates the site.
5. Open the site, check it works, then switch on aeroplane mode and reload to
   check it works offline.

Leave Cloudflare Web Analytics off: the privacy page promises no analytics.

### 3. Google Play (next year, $25 one-off)

1. Make a Google Play developer account (personal) and pay the one-off fee.
2. Build the app bundle with the steps in `android/README.md`.
3. Create the app in Play Console and paste the listing from `android/store-listing.md`.
4. Link the app to the website with the fingerprint step in `android/README.md`.
5. Run a closed test: new personal accounts need at least 12 testers opted in
   for 14 days in a row before the app can go public.
6. Apply for production access, then publish.

## Checks a person must do

- [ ] Open the live site in Chrome, Firefox and Safari (computer and phone) with
      the browser console open, and confirm there are no security-policy errors.
      Not possible from the build environment, which has no browser.
- [ ] Screen reader pass (TalkBack and VoiceOver) through setup, Tonight, Shelf,
      List and More.
- [ ] Human food-safety review of recipes, allergens, shelf lives and the
      food-to-FoodKeeper matching (`packages/data/sources/foodkeeper-map.json`).
- [ ] Name check: search for apps and trademarks already called "Half Onion".
- [ ] Independent security review, only if household sync is ever switched on.

## Still to make

- [ ] Google Play feature graphic (1024 × 500) and phone screenshots, once the
      site is live.
