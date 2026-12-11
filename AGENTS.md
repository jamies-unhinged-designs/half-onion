# AI Agent Instructions

APCS version: 1.2

This project uses `AI/PATCHES/` as its canonical task-state home for bounded
work orders.

Read this file at the start of every task, even if your tool does not load it
automatically. Read `README.md` for project-specific setup and use. Read
`AI/CURRENT_HANDOFF.md` only if it exists.

## Authority and evidence

- Follow applicable safety requirements and explicit task instructions.
- The current repository state—source, tests, configuration, and observed
  build/runtime behavior—is authoritative for what is implemented.
- Project documentation describes intended behavior. If it conflicts with the
  repository, investigate relevant evidence and report the conflict; do not
  silently choose one.
- Accepted decisions record rationale, not proof of current behavior. Handoffs,
  plans, and reviews are orientation or recommendations, not specifications or
  history. Git history records changes but does not prove a claim is correct.
- Mark material findings **verified** only after checking them against
  identified files, tests, commands, or observed behavior; otherwise mark them
  **unverified**. Do not let an assumption become an established fact by
  repetition.

## Governance and working rules

Bootstrap, research/planning, architecture approval and implementation are
separate scopes. An agent-generated architecture is a proposal until the owner
approves the identified revision. Before implementation, verify a durable
project decision recording the owner's actual architecture approval and its
limits, and verify an explicitly bounded implementation assignment. The owner's
direct assignment can supply this authorization in the same message; do not
demand a second approval for work already expressly authorized. Approval of
architecture grants direction only; it does not authorize every proposed
feature. Do not infer approval from a plan, status field, commit, test or
silence. Record material design changes for renewed review/approval. Repository
evidence establishes what is implemented; approved design establishes intended
direction. Use proportional review, with independent architecture assessment
for consequential design decisions; record unavailable required review or an
explicit owner exception and residual risk. Keep one canonical task-state home
(`AI/PATCHES/`).

**Working rules.** A direct, bounded owner assignment (including one the owner
pastes) or a recorded approval authorizes its named scope; do not ask for the
same approval twice, and resume interrupted authorized work after reconciling
its state. Make reasonable, reversible in-scope choices and record the
assumption; return material scope, risk or authority changes to the owner. Scale
review to risk: self-verify small reversible corrections; normal bounded code
changes get independent review. Leave unrelated local work (uncommitted,
untracked or ignored) untouched and unstaged; it is a safety check, not a
reason to re-ask, but an actual collision, overwrite or publication risk is a
stop. Before committing or pushing, inspect status, the staged diff and every
outgoing commit, and stage only intended files; never reset, rebase, force-push
or rewrite history to resolve a problem. Keep handoffs short and evidence-based.
None of this grants implementation, spending, deletion, credential use, public
posting or external actions that the assignment does not name.

## Starting work

1. Check the current repository, branch, working-tree state, and `HEAD`; read
   the task and confirm its scope and expected checks.
2. If `AI/CURRENT_HANDOFF.md` exists, inspect relevant changes since its
   `Last verified: YYYY-MM-DD @ <commit>` marker **outside
   `AI/CURRENT_HANDOFF.md`**. A difference in `HEAD` alone—including a
   handoff-only commit—does not make it stale. Use
   `git diff --stat <commit> -- . ':(exclude)AI/CURRENT_HANDOFF.md'` and
   `git status --short`, and inspect relevant untracked files. Treat relevant
   outside changes, a missing/unavailable marker, or unresolved divergence as
   possibly stale; verify claims directly.
3. Inspect the relevant source, tests, configuration, and documentation before
   changing anything. Preserve the project's existing layout (`half_onion/` and
   `tests/`).
4. Check that no other agent is modifying the same working folder or branch.
5. If the handoff points to an active approved patch, read it and follow its
   scope and acceptance criteria. Verify its claims about existing state against
   the repository. Return material scope changes to the owner for approval; do
   not silently expand the task.

## Working safely

- Keep work focused. One meaningful task per chat is a strong guideline, not a
  rigid rule; continue when the context remains clear and useful.
- Only one agent may modify a given working folder/branch at a time. For
  genuinely parallel work, use separate workspaces and branches, then integrate
  and verify the combined changes.
- Make only scoped changes. Run appropriate checks and report their actual
  outcomes as passed, failed, or not run.
- Stage 1 constraints: Python 3.8+ standard library only; pure deterministic
  code; no network calls, no secrets, no third-party dependencies, and no UI.
- Food-safety and allergen constraints from `AI/PLANS/ARCHITECTURE.md` are hard
  constraints, never soft preferences; every shelf-life value requires an
  explicit source field.
- Keep credentials, tokens, private user data, and other sensitive or
  local-only material out of Git and AI-readable project memory, including
  prompts and files under `AI/`.
- Use Git commits as recovery points. Commit meaningful work, including clearly
  identified WIP/checkpoint work when unfinished changes need to survive or be
  handed off. A handoff does not preserve uncommitted code.

## Checks

Run the unit test suite with:

```sh
python -S -B -m unittest discover -s tests -t .
```

From Stage 2 the TypeScript workspace is checked as well (Node 22.18 or newer);
`npm test` runs the Python tests, the TypeScript tests and the type check:

```sh
npm ci && npm test
```

## Handoffs and task completion

- Create or update `AI/CURRENT_HANDOFF.md` only when useful current orientation
  exists; do not create an empty handoff or a task-history archive. Keep it
  concise, replace obsolete information, and verify it against the stated
  commit before setting `Last verified: YYYY-MM-DD @ <commit>`.
- A handoff is orientation only. Include only useful current status, the
  immediate next step, active blockers or risks, and pointers to authoritative
  project materials. Verify its claims from the repository before relying on
  them.
- At task end, report changed files, checks and outcomes, remaining work or
  risks, branch and commit, and explicitly state
  `committed: yes/no; pushed: yes/no`. Never describe uncommitted work as
  safely preserved.
- Update other project documentation only when work changes it or produces
  concise, reusable, verified knowledge.
- Keep task state and results in `AI/PATCHES/`; keep the handoff a short
  orientation pointer, not a duplicate tracker.
