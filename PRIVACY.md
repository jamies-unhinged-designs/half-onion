# Privacy (draft)

*Draft for the maintainer to review before release; not legal advice.*

Half Onion keeps your household's data on your device.

- **What is stored:** your setup choices (region, diets, allergies, foods you
  avoid, equipment, staples, dinner time, shopping day), the foods on your
  shelf and list, leftovers, and what you used, froze or binned.
- **Where:** in your browser's local storage on this device. Nothing is sent to
  a server. There are no accounts, email addresses, phone numbers, advertising
  IDs, analytics or third-party code.
- **Reminders:** scheduled on your device. No push service is used.
- **Your control:** More → Export saves everything to a file; Import restores
  it; Reset deletes it. Clearing the browser's site data also deletes it.
- **Household sync** (sharing a list between phones) is built but switched
  off, and is not in any release. It has not had its security review. If it is
  switched on later, only the list, shelf, leftovers and history would be
  shared, never your setup answers or allergies; everything would be encrypted
  on the device before it leaves, and the key would never reach a server. The
  relay server would see a random household id, the size and timing of
  encrypted updates, and devices' network addresses. See
  `AI/PLANS/SYNC_THREAT_MODEL.md`. This section must be rewritten before sync
  ships.
