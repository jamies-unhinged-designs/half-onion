# Household sync: design and threat model

**Status: built, switched off, NOT REVIEWED, NOT DEPLOYED.**

Household sync must not be switched on in any release until an independent
security reviewer has read this document and the code and signed it off. Until
then it exists only in builds made with `VITE_SYNC=on`, for testing with test data.

Decision record: J chose "Build it, switched off" on 2026-12-11. No hosting or
paid service has been set up.

## What it does

Members of one household share their shopping list, shelf, leftovers and the
history of what was used, frozen, binned or cooked. Each device keeps working
offline, and changes merge when it reconnects.

**Not shared:** the setup answers. Allergies, diets, foods avoided, equipment,
staples, region and reminders stay on each device.

## How it works

| Part | Where | What it does |
| --- | --- | --- |
| `packages/sync/src/doc.ts` | device | Yjs CRDT document: maps `list`, `shelf`, `leftovers` keyed by item id; append-only arrays `events`, `cooked`. |
| `packages/sync/src/crypto.ts` | device | One random 32-byte household key. libsodium KDF (context `HalfOnio`) derives the update key (id 1) and the relay token (id 2). Every update and snapshot is sealed with XChaCha20-Poly1305, a random 24-byte nonce, and additional data `half-onion/v1/<kind>/<household id>`. |
| `packages/sync/src/invite.ts` | device | Join code `ho1.<id>.<key>.<relay>`, shared as a link after `#join=`. The part after `#` is never sent to a web server. Relay must be `wss://` (or `ws://localhost` for development). |
| `packages/sync/src/client.ts` | device | Sends each local change sealed, applies others' changes, uploads a sealed snapshot every 100 confirmed changes. |
| `app/src/lib/householdSync.ts` | device | Links the app's state to the document, saves the document and the household code in local storage, reconnects with backoff. |
| `packages/relay` | server | Blind store-and-forward relay. Keeps everything in memory. Development server only (`npm start -w @half-onion/relay`, port 8787). |

## What the relay can see

- A random 16-byte household id (as hex).
- A SHA-256 hash of each household's relay token, pinned when the household first connects.
- How many sealed updates each household sends, their sizes and when they arrive.
- The network addresses of connected devices, and when they connect.

It never receives the household key, and it cannot read or change what is
shared without detection.

## Threats

| Threat | What happens now | Gap or question for the reviewer |
| --- | --- | --- |
| Relay operator reads the data | Cannot: sealed with a key it never sees. | None known. |
| Relay changes, reorders or moves data between households | Changes fail to open (AEAD). Additional data binds version, kind and household. Reordering and replay are harmless because CRDT updates are idempotent and commutative. | Relay can drop or withhold updates (denial of service). Devices cannot tell. |
| Network attacker | `wss://` only. Content is sealed anyway. | Certificate pinning not used. |
| Someone gets a join link | They become a full member: read, change, delete. | No way to remove a member or rotate the key yet. Leaving only stops sharing on that device. The fix is a new household. |
| Lost or stolen phone | Holds the key in local storage. | Same as above. No forward secrecy: an old key reads all past data held by the relay. |
| Malicious member | Can delete or change anything shared, or upload a snapshot with deletions. | No per-member signatures, so no record of who changed what. Consider signing updates with per-device keys. |
| XSS or a bad dependency in the app | Could read the household key from local storage. The built page has a Content Security Policy (`app/scripts/csp.ts`): no inline scripts or styles, `'wasm-unsafe-eval'` only in sync builds, `connect-src` limited to the relay. | Check the policy in real browsers (libsodium's loading has not been tried under it). Pin and audit `libsodium-wrappers`, `yjs`, `ws`. |
| Household id squatting | The first device to say hello pins the token hash. Ids are 128-bit random, so guessing is not practical. | The relay operator could squat on ids it sees. Harmless to confidentiality; it is a denial of service. |
| Relay overloaded | Limits per message (64 KB update, 1 MB snapshot), 5000 updates before a snapshot is required, 10,000 households, 600 messages a minute per connection, households idle 90 days deleted. | Limits are guesses. ARCHITECTURE.md said one year idle; 90 days chosen here, to confirm. No limit per network address. |
| Document growth | Snapshots trim the relay's log. | Yjs keeps tombstones, and `events`/`cooked` grow forever. Needs a trimming policy. |
| Join link left behind | Removed from the address bar on open. | Stays in whatever chat app it was sent through. Consider a QR code shown in person instead. |
| Importing a backup or deleting everything while sharing | The app stops sharing on this device first, so it cannot wipe the household. | Confirm this is the behaviour users expect. |

## Before it can be switched on

1. Independent security review of `packages/sync`, `packages/relay` and `app/src/lib/householdSync.ts`, against this document.
2. Check the Content Security Policy in real browsers with sync switched on.
3. A decision by J on hosting: who runs the relay, where, the monthly cost, an abuse contact, and log retention (the relay itself keeps no logs).
4. Persistent storage for the relay (it is memory only now).
5. PRIVACY.md updated to describe what the relay sees.
6. Member removal and key rotation, or a clear warning in the app that a household cannot remove anyone.

## Trying it locally

```sh
npm start -w @half-onion/relay                 # dev relay on ws://localhost:8787
VITE_SYNC=on npm run dev -w @half-onion/app    # app with sync switched on
```

Open the app in two browser profiles, start a household in one (More → Share
with your household), and paste the join link into the other.
