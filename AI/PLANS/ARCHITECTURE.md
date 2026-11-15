# Half Onion

**Dinner from what you already have.** A free, open-source app that answers "what's for dinner?" in ten seconds, starting with the food that needs eating first — so households spend less, bin less and eat better without having to care about any of that.

*The name: every fridge has half an onion with no plan.*

## 1. The problem, and why this beats what exists

Every day, in every home, someone has to decide what's for dinner — usually tired, late, and with only a vague idea of what is in the fridge. That small decision, made badly a few billion times a day, sits behind three large problems.

- **Waste.** The world threw away 1.05 billion tonnes of food in 2022, and households were responsible for 60% of it: 79 kg per person per year, with only 7 kg separating the averages for high-, upper-middle- and lower-middle-income countries. Food loss and waste generate an estimated 8–10% of global greenhouse gas emissions. [1]
- **Money.** The US EPA prices consumer food waste at $728 per person per year — $2,913 for a family of four, about 11% of household food spending. [2]
- **Diet.** Food systems cause roughly a third of human-made emissions [3], and poor diet was linked to 11 million deaths in 2017, led by too much salt and too little whole grain and fruit. [4]

Research into why good food gets binned at home keeps finding two mundane causes: people forget what they have, and they don't know what to make from the odds and ends. [5] Both are information failures at the moment of decision, which is exactly where a phone can help.

**Why this problem.** Eating is the one high-impact activity everyone decides on daily, the cheaper choice is often the healthier and lower-impact one, and an app helps a single household on day one with no network effect to bootstrap.

**What already exists, and where it stops**

- **Pantry and expiry trackers** want a full inventory typed in and kept current. The effort arrives long before any payoff.
- **Recipes-from-ingredients apps** (SuperCook, a wave of "AI fridge" apps) make you re-enter ingredients each time, return fixed recipes and remember nothing about your kitchen; they are closed-source and commercially funded.
- **Open-source kitchen tools** (Grocy, Mealie, Tandoor, KitchenOwl) are capable but built for self-hosting, which in practice means running your own server, and they centre on inventories, recipe libraries or lists, not the dinner decision. [6]
- **Surplus marketplaces** (Too Good To Go, Olio) deal with shop and neighbour surplus, not the decision at home.
- **Brand programmes** (Hellmann's Fridge Night) showed the behaviour works, but as a campaign, not a commons.

The pieces exist. The combination doesn't: a zero-setup, offline, free tool that owns the dinner decision and is run as a public good.

**Six design bets**

1. **Start from the food, not the recipe.** The question is "what needs eating?", never "what do I fancy, and what must I buy?"
2. **Track only what's at risk.** A *use-first shelf* holds the dozen or so perishables that really get wasted. No full inventory, no quantities, no barcodes.
3. **Capture rides on the shopping list.** Ticking an item off in the shop puts it on the shelf with a sensible shelf life. Logging is never a separate chore.
4. **Flexible templates, not fixed recipes.** Frittata, fried rice, soup, dal, traybake, stir-fry: about 40 patterns with substitution rules cover thousands of fridge states. No AI required, and it works offline on a cheap phone.
5. **Selfish first, good by default.** It sells time and money. Health and footprint arrive through defaults: pulse- and vegetable-led templates rank well because they are cheap and absorb leftovers. Those nudges are disclosed and can be switched off. No guilt, no lectures.
6. **Useful with zero data.** Nothing tracked? Tap what needs using and get three dinners. A lapse is never punished.

## 2. Why people keep using it

- **Cue.** One that already exists: the late-afternoon "what's for dinner?" Optionally, one local notification at the household's chosen time, sent only when something is about to turn: *"Spinach and yoghurt: 1 day left. 3 dinners ready."*
- **Action.** Open, see three cards, tap one. Target: decided in under ten seconds.
- **Reward.** Immediate: the decision is gone. Then a "rescued" tick and running totals of meals rescued and money saved, which never reset.
- **Investment.** Every tap teaches the app this household's staples, tastes and real shelf lives, so suggestions and "skip buying this" hints sharpen.
- **Weekly ritual.** *Use-up night*, the evening before shopping day: one clear-the-fridge meal and a "shop lighter" list. In a five-week study completed by 911 Canadian families, committing to one use-up meal a week cut self-reported food waste by a third, and eight in ten were still doing it eight weeks later. [5][7] It was brand-funded and self-reported, so treat it as promising, not proven. If a third held against the EPA figure, that is roughly $970 a year for a US family of four.
- **Household.** The shared grocery list is the anchor: households already keep one and open it every week.

*Example.* Tuesday, 5:10 pm: spinach (red), half a tub of yoghurt and yesterday's roast vegetables (amber). Tonight offers spinach and chickpea curry, a roast-veg frittata, or yoghurt flatbreads. Tap, cook, tick. Sunday's recap: *4 meals rescued, about £9 saved.*

Deliberately absent: feeds, streaks that break, badges for opening the app, more than one notification a day. Success means *less* time in the app.

## 3. Core features

**MVP**

- **Tonight:** three suggestions ranked by what needs using, each saying why ("uses spinach, 1 day left"), with a "missing one thing" tag.
- **Quick pick:** a tap-what-needs-using grid that works with nothing tracked.
- **Use-first shelf:** perishables with a green, amber or red state (colour plus label), default shelf lives, and one-tap *used / froze / binned*.
- **Shared shopping list:** ticking an item adds perishables to the shelf; a "just shopped" tap grid covers shops done without it.
- **About 40 templates** with substitution rules; quantities as per-person ratios, not grams.
- **Hard dietary settings:** allergens and exclusions (vegetarian, vegan, halal, kosher, gluten-free) enforced as constraints, never as preferences.
- **Staples checklist** (one-off) and **leftovers** ("made extra" goes on the shelf with a short safe life).
- **Use-up night, shop-lighter list, weekly recap,** and a conservative savings tally labelled "about".
- **Household sharing** by QR code, end-to-end encrypted.
- Fully offline, local notifications, one region pack, one-tap data export.

**Later**

- Receipt or fridge photo to shelf, using on-device recognition only.
- Freezer inventory and a "cook once, eat twice" planner.
- Per-food storage and "is this still good?" guidance, with a date-label explainer.
- Optional lenses: nutrition (veg, pulses, whole grains per week), footprint, cost.
- Community packs for regions, cuisines and languages; fixed recipes written in Cooklang.
- Hand-offs to local sharing and surplus services for food you won't use.
- Web and desktop companion: the same app in a browser, joined by QR.
- An opt-in open dataset of what households waste and why — evidence for pack-size and labelling changes upstream.

## 4. Architecture

**Principles:** local-first; no accounts; no server compute per user action; deterministic rules over machine learning; static content; everything self-hostable.

**Mobile stack.** One TypeScript codebase: a Svelte and Vite installable web app, wrapped with Capacitor for Android and iOS (app stores and F-Droid). The same build is the web and desktop companion. One language across app, engine, relay and tooling suits a small team or AI agents, and a text-and-cards interface doesn't need native rendering.

Packages: `core` (pure engine, no dependencies), `data` (packs, validators), `app`, `relay`, `tools`.

**Backend: two deliberately dumb pieces**

1. **Static packs.** Versioned, signed files of foods, templates, tips and translations on any static host. Downloaded once, then updated as small deltas.
2. **Blind relay.** A tiny store-and-forward service for household sync: it accepts encrypted blobs for a household ID, returns blobs since a cursor, and accepts compacted snapshots. No user table, no access to content, size and rate caps, and idle households deleted after a year. Payloads are a few kilobytes, so the design target is one small server for hundreds of thousands of households.

**Data model**

*Static packs (read-only)*

- **Food:** localised names, category, role (base, veg, protein, flavour), tags (pulse, wholegrain), allergens, shelf life by storage *with its source*, date type (use-by or best-before), price band, footprint band.
- **Template:** slots (role, accepted tags, required or optional), staples needed, method steps with placeholders, time, equipment.
- **Tip:** storage, freezing and "still good?" advice per food.
- **Pack manifest:** region, locale, version, hash, signature.

*Household state (synced, encrypted)*

- **Household:** hard exclusions, equipment, shopping days, staples, region.
- **List item:** food or free text, note, who added it, when ticked.
- **Shelf item:** food, date added, storage, estimated use-by, amount (full, half, a little), origin.
- **Event:** used, frozen, shared or binned (optional reason), template, time. Append-only, rolled into monthly totals.
- **Learning:** shown and picked counts per template; shelf-life adjustment per food.

*Device only:* notification schedule, interface state, telemetry consent.

Shelf-life defaults come from open food-safety data. The USDA's FoodKeeper dataset is published as JSON and listed on data.gov under a CC0 licence [8]; regional equivalents supplement it.

**Suggestion engine.** Hard filters run first: allergens, exclusions, equipment. Then, for each template, slots are filled with the most urgent compatible shelf items, then staples. The score adds urgency rescued, completeness (nothing or one thing missing), household taste and variety, plus a small, disclosed bonus for pulse- and vegetable-led fills. The top three from different template families are returned, each with its reason. This is integer arithmetic over a few hundred candidates: milliseconds on any phone, fully explainable, and testable against fixed expected outputs.

**Offline and privacy.** The phone is the source of truth. Household state is a CRDT document (Yjs) stored on the device. Changes are encrypted on the device with a household key (XChaCha20-Poly1305 via libsodium) and relayed as opaque updates; clients periodically upload an encrypted snapshot so the log can be trimmed. Joining a household means scanning a QR code that carries the ID and key, and the key never reaches a server. There is no email, phone number, advertising ID, analytics library or third-party SDK. Reminders are scheduled on the device, so no push service is involved. Builds are reproducible.

**Low-energy, low-compute choices**

- No language model or cloud inference anywhere in the core loop.
- No photos or video by default: an open-licensed icon set and a text-first interface.
- Budgets enforced in CI: app shell under 300 KB compressed; region pack under 1 MB; install under 15 MB; cold start under 2 seconds on a 2 GB Android phone; under 1 MB of data a month.
- Sync on open and on change, a live connection only while the app is on screen, and no background polling.
- Runs on old phones (Android 8+, iOS 15+), so the app is never a reason to replace one.

## 5. How it's sustained (no ads, no data selling)

- **Cheap by construction.** No per-user compute and no media hosting: running costs are a static host, one small relay and store fees. A realistic core is two part-time maintainers and a food-safety reviewer.
- **Public money, public code.** Governments now carry hard targets: EU member states must cut food waste per person by 30% across retail, food service and households by 2030, against a 2021–2023 baseline. [9] Councils typically pay by the tonne to collect and treat food waste. Offer them localisation, pilots and evaluation as paid work on the shared codebase, alongside public-interest technology grants for core maintenance and security review.
- **Pay what it saved you.** At most once a quarter the recap may say: *"About £60 saved since spring. Chip in?"* Donations go through a transparent fiscal host with a published budget.
- **Contributors beyond coders.** Recipes, translations and regional food data live in plain text, so cooks, dietitians and translators can contribute without touching code.
- **Governance.** A non-profit fiscal host; a short charter that forbids ads, tracking and data sales; app code under MPL-2.0 (store-compatible, modifications stay open), relay under AGPL-3.0, content under CC BY-SA; and a trademark policy so ad-stuffed clones can't trade on the name.

## 6. How impact is measured

The rule: claim little, prove it, publish the method.

- **Product health:** median time to decision (target under 10 seconds); share of households still active in weeks 4, 12 and 26; rescues per household per week.
- **Outcomes:** food rescued in kilograms, money saved, and the share of cooked meals built on pulses, vegetables and whole grains.
- **Three layers of evidence:**
  1. On-device statistics, visible only to the household.
  2. Opt-in anonymous weekly counters (coarse buckets, no identifier, random send delay, no IP addresses kept) feeding a public dashboard.
  3. A controlled study with a university or waste authority: a waitlist design, with households weighing a kitchen caddy in baseline and follow-up weeks. Self-reports flatter; in the use-up study, simply filling in a weekly survey reduced waste. [5]
- **Conservative conversion.** A "rescue" counts only when an item is used in its last two days. Until trial data exists, halve the total to allow for food that would have been eaten anyway. Convert to money and emissions with conservative published factors, shown as ranges.
- **Its own footprint.** Publish relay energy, data per household and battery cost per session every year.
- **Kill criterion.** If, after two redesign cycles, fewer than 15% of onboarded households are active in week 8, or the weighed study shows no reduction, change the capture model instead of adding features.

## 7. Top three risks

1. **People stop feeding it and it goes blind** (most likely). *Handle it:* the list does the capturing; the shelf stays small; quick pick works with no data; stale items fade out with a one-tap "still got this?" instead of a guilt screen; every proposed feature is tested against "does it add a tap?"
2. **Food-safety or allergen harm** (most severe). *Handle it:* shelf lives come only from cited official sources and are conservative for meat, fish, dairy and leftovers; learning may shorten a shelf life but never extend a high-risk one; use-by is a hard date and best-before means "check"; allergens are hard constraints verified by randomised tests on every build; no machine-generated recipe ships without human review; the app says plainly that it supports judgement and does not certify safety.
3. **Food is local, and a small team can't write for the world.** *Handle it:* go deep in one region before going wide; define a pack format with validators so communities own their cuisine; require two reviewers per pack change, one responsible for safety fields; keep region-specific features out of the core.

## 8. Phased build plan (for an AI agent or small team)

**Ground rules for the builder**

- The engine is pure and deterministic. Every rule gets a test before it gets a screen.
- No network calls except pack download and relay sync. No third-party SDKs.
- Never invent food-safety data. Every shelf-life value carries a source field, and the build fails without it.
- All text is externalised from day one. The budgets in section 4 are build gates.
- Record each significant decision as a short decision record in the repo.
- Review gates: anything touching allergens, shelf lives or encryption is signed off by a human or a stronger reviewing agent that did not write it.
- Do not start a phase until the previous one meets its "done when".

**Phase 0 — Foundations**

- *Build:* monorepo, licences, charter, CI, schemas for every entity, threat model, budgets.
- *Done when:* an empty app builds for Android, iOS and web, and schema and budget checks run on every commit.

**Phase 1 — Data and engine, no interface**

- *Build:* about 150 of the most-wasted foods with sourced shelf lives; staples; 25 templates; substitution rules; the engine in `core`; a command-line harness that prints three suggestions for a given shelf.
- *Done when:* 200 fixed scenarios pass; 100,000 randomised shelves produce zero allergen or exclusion violations; results arrive in under 50 ms on a low-end profile; three home cooks rate at least 80% of sampled suggestions "I'd cook that".

**Phase 2 — Single-player app**

- *Build:* onboarding in under 60 seconds (diet, staples, dinner time), Tonight, quick pick, shelf, used/froze/binned, leftovers, tally, local notifications, accessibility pass.
- *Done when:* a first suggestion appears within a minute of install; everything works in aeroplane mode; five non-technical testers complete the loop unaided.

**Phase 3 — List and household sync**

- *Build:* shopping list, tick-to-shelf, CRDT state, encryption, relay, QR join, snapshot compaction.
- *Done when:* two phones and a browser converge after conflicting offline edits; an automated test proves the relay holds only ciphertext; the relay runs from one container with self-hosting notes.

**Phase 4 — Rituals and closed beta (MVP complete)**

- *Build:* use-up night, shop-lighter list, weekly recap, opt-in counters; a six-week beta with 50–100 households.
- *Done when:* median decision time is under 10 seconds; week-4 activity and rescue rates are reported; the top three friction points are fixed; a go/no-go is made against the kill criterion.

**Phase 5 — Public launch, one region**

- *Build:* store and F-Droid releases, reproducible builds, independent security review of sync, contribution guide, pack pipeline, second language, web companion.
- *Done when:* an outside contributor lands a template and a translation without hand-holding.

**Phase 6 — Proof and scale**

- *Build:* weighed-waste study with a partner; three more region packs; optional on-device capture; lenses; freezer planner; open dataset; first council deployment.
- *Done when:* an independent evaluation is published, whatever it shows.

## Sources

1. [UNEP Food Waste Index 2024, key messages](https://wedocs.unep.org/bitstream/handle/20.500.11822/45275/Food-Waste-Index-2024-key-messages.pdf?sequence=4)
2. [US EPA, cost of consumer food waste (2025)](https://www.epa.gov/sustainable-management-food/feed-it-onward)
3. [FAO, food systems and global emissions](https://www.fao.org/newsroom/detail/Food-systems-account-for-more-than-one-third-of-global-greenhouse-gas-emissions)
4. [The Lancet, dietary risks (GBD 2017)](https://doi.org/10.1016/S0140-6736%2819%2930041-8)
5. [Unilever, one Use-Up Day a week](https://www.unileverusa.com/news/2021/one-use-up-day-a-week-cuts-food-waste-by-third/)
6. [Cooklang, open-source recipe managers in 2026](https://cooklang.org/blog/18-open-source-recipe-managers-2026/)
7. [Hellmann's and BEworks, Canadian study release](https://newswire.ca/news-releases/new-canadian-study-finds-canadians-can-reduce-household-food-waste-by-a-third-with-just-one-use-up-day-per-week-866844575.html)
8. [USDA FSIS, FoodKeeper data](https://catalog.data.gov/dataset/fsis-foodkeeper-data)
9. [European Commission, food waste reduction targets](https://food.ec.europa.eu/food-safety/food-waste/eu-food-waste-relevant-legislation/food-waste-reduction-targets_en)
