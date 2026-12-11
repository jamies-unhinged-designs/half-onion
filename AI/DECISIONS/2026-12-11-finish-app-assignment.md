# Assignment to finish the app (Stage 2 onward)

Recorded 2026-12-11 by Claude (Claude Duet), from the owner's words as relayed
by the project's coordinator session: J asked to "just finish the whole app
essentially" as a free app to help people, and to be left to it. The wording
reached this session second-hand, so it is **unverified** until J confirms it,
for example by merging the work.

What this covers, following [ARCHITECTURE.md](../PLANS/ARCHITECTURE.md) §8 and
the [gap report and build plan](../PLANS/GAP_REPORT_AND_BUILD_PLAN.md):

- The TypeScript codebase the architecture names (`packages/core`,
  `packages/data`, `app`), with the Python engine kept as the reference that the
  TypeScript engine must match.
- Work lands on branches and pull requests; J reviews and merges.

What it does not cover: publishing, store accounts, spending, making the
repository public, choosing licences, or shipping household sync before an
independent security review. Food-safety and allergen data still need the human
sign-off the architecture requires.

## Later decisions (relayed from J the same day)

- Regions: UK and South Africa first, maybe Australia later.
- Shelf-life data: J uploaded the FoodKeeper JSON; it is the US baseline, with
  UK figures from the Food Standards Agency.
- South Africa leftovers: keep the US figure of 3 days (J: "Keep 3 days").
- Household sync: build it, switched off (J: "Build it, switched off"). No
  hosting or paid services; the relay is code and a local development server
  only. It needs an independent security review before it can be switched on.
- Release (J: "Yeah, you can set it up that way. I don't have money currently
  to do the Google Play Store. Maybe next year in Jan I will."): code public on
  J's open-source GitHub account, website on Cloudflare Pages (free), Google
  Play later via a website wrapper, no Apple, no paid services, sync stays off.
  A permissive licence was asked for; MIT was chosen. J moves the repository,
  connects Cloudflare and opens the Play account.
