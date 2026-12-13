---
name: create-prd
description: Turn the interactive session of the «quiero desarrollar algo nuevo» lane into a new Mood Table epic. Decides with the user whether the epic needs its own PRD (structure of docs/pr-babysitter.md, IDs with their own prefix) or only a line in docs/PRD.md, writes it, creates the epic in Linear (or turns a capture into it) and opens the docs PR. Comes before /create-story.
argument-hint: "[capture-id]"
disable-model-invocation: true
---

# Create PRD

Something new enters the project by one of two lanes (D143 in `docs/idea-mood-table.md`; how this
skill closes it, D148). «Lo apunto y
lo vemos» is `/capture`. «Quiero desarrollar algo nuevo» is an **interactive session** where the user
thinks out loud with the agent, on purpose chaotic, and then this skill. It turns what came out of the
session into something homogeneous that the story skills can read: a **source document** for the
new epic, and the epic itself in Linear. After it, `/create-story <epic>` fills the epic with stories.

A new epic gets its own PRD **only if it needs one** (D142); a small one is a line in the root PRD.
That choice is the user's, at the gate; the skill recommends.

Input:
- **The session**: this conversation, before the skill was invoked. It is the main input.
- `$ARGUMENTS` (optional) = the ID of a **capture** that turned out to be a new epic. The capture
  becomes the epic: it keeps its ID, its history and its links.

## Language

Instructions here are in English, but **talk to the user in Spanish, and write the documents and all
Linear content in Spanish**. Use the root PRD's glossary (PRD §8); a new term goes into it, never into
a glossary of the new document (D142), so two documents never call the same thing differently.

## Steps

1. **Load context.**
   - **The session.** Collect what was said about the new epic: the problem, who it is for, what they
     expect, what is in and out, what was decided and what was left open. If the conversation holds
     no session about something new (the skill was run cold), stop: say that `/create-prd` comes
     after an interactive session (`docs/instructions/workflow.md` §1) and write nothing. Asking the
     questions here would turn the skill into the session, without the thinking out loud.
   - **The capture**, if `$ARGUMENTS` has an ID (`get_issue`). It has to be a capture still
     unclassified as anything else: **no type label and no parent**. A type label means the user
     accepted it as a story, a spike or a chore, which go by `/create-story`, `/create-spike` or
     their own plan; a parent means it already belongs to an epic. If it has either, stop, say which
     lane it belongs to and write nothing. Its state does not matter: it may still be in Triage, or
     the user may have moved it to Backlog.
     Its «Qué» quotes the user and is part of the input; its «Clasificación sugerida» is not, since the
     session has already decided that it is an epic.
   - `docs/instructions/workflow.md` §1 and §3 (the chain, and the table of source documents) and
     `docs/instructions/linear.md` §1 to §3 (epics, states, labels).
   - **The root PRD** and every epic PRD in the §3 table. Read their parts through that table, never
     by a section number you remember: users, expectations, stories, scope, assumptions, open
     questions and glossary. You need them to place the new epic, to reuse their users and
     expectations instead of inventing look-alikes, and to pick IDs that do not collide.
   - **The epics in Linear** (`list_issues` for the project, without a search text): the issues
     without a parent whose title starts with an epic ID and ` · `, such as `H1 · …` or `PB · …`.
     Other issues have no parent too (captures in Triage, loose tasks), so filter by the title, and
     check the result against the list in `docs/instructions/linear.md` §1. This is so the
     new one does not duplicate an existing epic. If it overlaps one, say so at the gate: maybe it is
     a story of that epic, which is `/create-story`'s lane.
   - **What already exists in the repo.** Search the code, the tests and `docs/` for what the epic
     asks for. A session thinks out loud and may ask for something that is partly built already; if
     so, say so at the gate, since it changes how big the epic is, or whether it is one at all.
   - **Clashes with a decision.** Check what the session wants against the root PRD's out-by-decision
     part and constraints, and against the decisions in `docs/idea-mood-table.md`. A clash is not
     yours to settle.

2. **Recommend: own PRD or a line.** Give one recommendation with its reason, in a sentence.
   - **A line in the root PRD** when the epic is one more need of the product's users, fits under
     the product's existing expectations and its scope fits in a sentence. Like H1-H5 and S1-S3.
   - **Its own PRD** when it has content of its own: its own problem or users (as PB, a development
     tool, not product), several needs that will become stories, or expectations, assumptions or
     open questions that are not the product's.

3. **Draft.** If something clashes with a decision, do not draft yet: go to the gate with the clash
   alone, as a decision for the user (keep the decision and drop or reshape that part, or change the
   decision in this same PR). Drafting a whole document around a decision the user may keep is work
   thrown away. Draft once they have decided.

   Nothing the session does not back goes in as fact: mark it *(asumido)*, or put it as an
   open question, and never invent it (`docs/instructions/workflow.md` §5). An empty part is better
   than a made-up one.
   - **A line:** a new bullet in the root PRD's stories part, in the same format as the others:
     `**H6 · Título.** Como **<usuario>**, quiero …, para …. *(E#)*`. Must-have takes the next H#,
     should-have the next S#. It cites the
     existing expectations it serves. If none fits, the epic is probably not small: say so, and
     propose either a new expectation or its own PRD.
   - **Where it came from.** If the epic comes from an item of the vision or from an open question,
     do not delete that item: mark it with a pointer to the new ID, the way the PRD marks a resolved
     question, so the history stays readable.
   - **Its own PRD:** fill [`assets/prd.md`](assets/prd.md) into `docs/<name>.md`, a short name in
     Spanish from its title.
     - **IDs.** A document ID of two letters, for its column in the table and for the epic's title
       (as `PB`), and a one-letter prefix for its elements (as PB's `B`: BE1, BH1, BA1, BQ1). Neither
       may be in use by another source document, nor be E, H, S, A or Q, which the root PRD uses
       bare.
     - **Users** the product or another source document already has are reused, not redefined
       (PB's maintainer, for instance).
     - **Its stories** (`<p>H#`) are needs, not Linear stories: how they split comes later, in
       `/create-story`.
   - **Glossary:** every new term the line or the document uses gets a row in the root PRD's
     glossary. A term another source document already defines (PB §8) is used as it is, not copied.
   - **Every list of epics** gets the new one: the scope part of the root PRD that lists them (for a
     line), the «Épicas» cell of the `PRD` column in the `docs/instructions/workflow.md` §3 table and
     the `PRD` row of its §1 table (for a line), and the list of epics in
     `docs/instructions/linear.md` §1 (always).
   - **The table** in `docs/instructions/workflow.md` §3 gets a column for an own PRD, with the
     sections it has (glossary: `PRD §8`). A line needs no column of its own: it lives in the `PRD`
     one.
   - **The epic** in Linear: its description is [`assets/epic.md`](assets/epic.md) filled in; its
     title, `<ID> · <título>` (`H6 · …`, or the document ID: `PB · PR Babysitter`); its priority,
     High for must-have and Low for should-have (`docs/instructions/linear.md` §1). No type label:
     epics have none.

4. **Human gate.** The user skips long texts and asks for detail when they want it, so keep it brief:
   - the recommendation (own PRD or line) and its reason;
   - **a line:** the line in full, and where it goes;
   - **its own PRD:** the IDs, one line per user, expectation and story, and the rest of the
     document as counts («3 supuestos, 2 preguntas abiertas»); offer the full text;
   - every *(asumido)* and every open question, one line each: these are what the user has to look
     at;
   - new glossary terms;
   - the epic: title and priority, and, for a capture, that the capture becomes the epic.

   A clash with a decision goes first, before anything else.

   Wait for approval. It covers everything step 5 does: the write to Linear, the commit, the push and
   the PR. Nothing is written, in the repo or in Linear, before it: an epic is work that someone will
   plan around. If the user changes something, redo the draft and show only what changed.

5. **Write** exactly what the user approved. If you want to change a word after the gate, even to
   fix it, show the change and ask again: the approval covers what they saw.
   - **Linear first**, since the PR needs the epic's ID.
     - **New epic:** `save_issue` without `id`: `team` and `project` Mood Table, no parent, `state`
       Backlog, the approved `title`, `description` and `priority`, no labels, no `estimate`.
     - **Capture:** `save_issue` with its `id`: the new `title`, `description` and `priority`, and
       `state` Backlog. Its old description goes under **Contexto** word for word, except the
       «Clasificación sugerida», with its headings one level down (`## Qué` → `### Qué`): the history
       of the epic should not depend on Linear's edit log.
   - **The repo, in one PR.** From an up-to-date `main`, create the branch `prd-<name>`, with the
     prefix the other branches carry (`docs/instructions/linear.md` §7), in a new worktree under
     `.claude/worktrees/`, without switching the branch of a checkout that has other work in it. **The branch name must not contain the epic's ID**: Linear
     links a PR by its branch name and moves the issue with it, so merging the PR would mark the epic
     *Done*, when an epic only closes with its children (`docs/instructions/linear.md` §2 and §7).
   - Write the files (the line or the document, the glossary rows, the lists of epics, the table
     column) and commit them as one step: `docs(prd): …`, with `Refs MOO-n` like any commit
     (`docs/instructions/linear.md` §7). Linear does not link commits, so it moves nothing.
   - Push and open the PR against `main`. Its description says what the epic is, links the document
     and says `Related to MOO-n`: Linear marks the PR as related to the epic and never moves its
     state, where `Fixes` would close it and `Refs` would still move it to *In Review*. It needs no
     OpenSpec change: it touches no requirement in `openspec/specs/`
     (`docs/instructions/workflow.md` §6).

6. **Close.** Give the epic's ID and link, and the PR's. The next step is `/create-story <epic>`,
   once the PR is merged: the story skills read the source document from `main`.
