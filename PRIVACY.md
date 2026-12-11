# Privacy

The privacy policy people read is the web page
[`app/public/privacy.html`](app/public/privacy.html), served at `/privacy.html`
on the website and linked from the app (More → Privacy policy) and from the
Google Play listing. Change that page, not this file.

*Not legal advice. J should read it before publishing and add a contact address
where the page marks one.*

Two points the page does not cover, because they are not in the released app:

- **Household sync** (sharing a list between phones) is built but switched off
  and has not had its security review. If it is ever switched on, only the
  list, shelf, leftovers and history would be shared, never setup answers or
  allergies, encrypted on the device with a key no server holds. The relay
  would see a random household id, the size and timing of encrypted updates,
  and devices' network addresses. The privacy page must be rewritten before
  sync ships. See `AI/PLANS/SYNC_THREAT_MODEL.md`.
- **Development builds** run on a developer's own computer and send nothing
  anywhere either.
