# Release checklist

What has to be true before Half Onion is published. Items marked **J** are
decisions or accounts only J can make or open; nothing here has been bought,
signed up for or published.

## Done on the branch

- [x] Offline web app builds under the size budget (`npm run build -w app`).
- [x] Builds are reproducible: `npm run repro -w app` builds twice and compares
      every file; CI runs it.
- [x] Content Security Policy in the built page (`app/scripts/csp.ts`): own files
      only, no inline scripts or styles, no network except a sync relay in a
      sync build. Not yet checked in a real browser, because no browser can run
      in the build environment.
- [x] Colour contrast meets WCAG AA in light and dark (`app/test/contrast.test.ts`).
- [x] Contribution guide (`CONTRIBUTING.md`) and draft privacy note (`PRIVACY.md`).
- [x] Food data credits and method (`packages/data/sources/README.md`).
- [x] Household sync built and switched off (`AI/PLANS/SYNC_THREAT_MODEL.md`).

## Checks a person must do

- [ ] Open the built app in Chrome, Firefox and Safari (desktop and phone), with
      the browser console open, and confirm no Content Security Policy errors.
- [ ] Screen reader pass (TalkBack and VoiceOver) through setup, Tonight, Shelf,
      List and More.
- [ ] Aeroplane-mode test: install, go offline, reopen, add food, get dinners.
- [ ] Human food-safety review of recipes, allergens, shelf lives and the
      food-to-FoodKeeper matching (`packages/data/sources/foodkeeper-map.json`).
- [ ] Independent security review before household sync is switched on.

## Decisions and accounts (J)

- [ ] **Name and trademark** check for "Half Onion".
- [ ] **Licences:** the design names MPL-2.0 (code), AGPL-3.0 (relay) and
      CC BY-SA (packs). No licence file is added until J chooses.
- [ ] **FoodKeeper outside the US:** confirm the licence on the data.gov listing
      (the copy used is a US government work).
- [ ] **Charter** (what the project promises: free, no ads, no tracking).
- [ ] **Public repository.**
- [ ] **Web hosting:** where the app is served. The host must send
      `Content-Security-Policy: frame-ancestors 'none'` and serve over HTTPS.
- [ ] **App identity:** the reverse-domain app id (for example `org.example.halfonion`)
      used by the Android and iOS wrappers. Needed before any Capacitor setup.
- [ ] **Store accounts:** Google Play (one-off fee), Apple developer (yearly fee),
      F-Droid listing (free, needs the public repository and a licence).
- [ ] **Relay hosting** for sync, only after the security review.
- [ ] **Security contact:** an address for people to report problems, for a
      `SECURITY.md`.
