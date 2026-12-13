---
name: create-story
description: Create user stories in Linear for a Mood Table epic with a source document (the product epics H#/S#, from the PRD, or one with its own PRD, like PB from docs/pr-babysitter.md), or complete a capture the user accepted as a story, and leave them in Backlog with As/I want/So that, non-goals, labels and priority. First step of the create-story → refine-story flow.
argument-hint: <epic-id | issue-id> [story idea | list of ideas]
disable-model-invocation: true
---

# Create story

First step of the flow **`/create-story` → `/refine-story`**. It fills the backlog: each story ends
up in **Backlog** with its intent and scope, but **without acceptance criteria and without a size**.
Both come later, in `/refine-story`, on purpose: criteria need the source document read with the
story already scoped, and the size is judged once the story has its criteria (D147 in
`docs/idea-mood-table.md`). Stories are not estimated (D144).

A story reaches this skill from one of two places:

- **An epic.** The skill creates new stories under it, from the ideas the user gives. It works in
  batch.
- **A capture accepted as a story.** A need noted mid-work with `/capture`, which the user then
  accepted in Linear's Triage inbox with a type (`Feature`, `Bug` or `Refactor`) and an epic. The
  capture becomes the story: it keeps its ID, history and links, so the skill completes it instead of
  creating a new issue.

Either way, the user validates every story before anything is written to Linear.

Input: `$ARGUMENTS` = an epic ID or an issue ID and, optionally, one or more story ideas.

## Language

Instructions here are in English, but **talk to the user in Spanish and write all Linear content in
Spanish**. The project writes documents in Spanish and code in English, and the glossary of the epic's
source document maps one to the other. Use its terms. If you need a term that is not there, propose
adding it to that glossary before using it, so the vocabulary does not drift.

## Steps

1. **Load context.**
   - The issue in `$ARGUMENTS` (`get_issue`), and work out which case it is:
     - an **epic** (an issue without a parent whose title starts with an epic ID: `H#` or `S#` from
       the PRD, the ID of an epic with its own PRD in the `docs/instructions/workflow.md` §3 table,
       such as `PB`, or `EN` or `FS`): new stories;
     - an issue labelled **`Feature`, `Bug` or `Refactor`** with an epic as parent and no `## Historia`
       section yet: a **capture** to complete. Load its epic too;
     - an issue still in **Triage**: stop. It has to be classified first, by hand, in Linear (accept
       it with a type and an epic). Classifying is the user's call, not this skill's;
     - an issue labelled **`Spike`**: stop. A spike is a question with a timebox, not a behaviour, and
       has its own lane: point to `/create-spike <id>`;
     - an issue labelled **`Chore`**: stop. A chore is a task, not a story: its plan goes in its own
       description (`docs/instructions/workflow.md` §6);
     - an issue that already has a `## Historia` section: stop. It is a story already; the next step is
       `/refine-story <id>`.

     When you stop, write nothing to Linear: the point is to send the issue to the right lane, not to
     fix it on the way.
   - `docs/instructions/linear.md`: §1, §3 and §5 (structure, labels, the flow).
   - The epic's existing sub-issues (`list_issues` with `parentId`), to avoid duplicating a story that
     already exists. For a capture, leave the capture itself out of that comparison.
   - **The epic's source document.** The ID at the start of the epic's title (`H1`, `S2`, `PB`…) tells you which
     one it is, and the table of source documents in `docs/instructions/workflow.md` §3 says where
     each part lives in it. Read the parts you need through that table, never by a section number you
     remember: the epic's story or stories (its H#/S#, or the BH# for PB), its expectations, scope,
     users, open questions and glossary. If the epic is not in the table (`EN` and `FS`, technical epics whose tasks hang
     without a story, `docs/instructions/linear.md` §1), stop and say so.
     That document is the source of truth. If something you want to write is not backed by it, mark
     it *(asumido)* instead of presenting it as fact.

2. **Propose.** Use a table when there are several stories. For each one:
   - **Title:** short and in Spanish, describing the observable behaviour, with no H#/BH# prefix. A
     capture's title often names a problem («Codex no revisa…»): propose one that names the behaviour,
     or keep it if it already does.
   - **Como / quiero / para:** the user role comes from the source document's users.
   - **Non-goals (2-4):** take them from the source document's vision and out-by-decision parts, from
     the document's other stories (another H#/S#, or another BH#) and from what sibling stories already
     cover. Explicit non-goals keep an implementing agent from over-building.
   - **Labels:** one type (usually `Feature`) and the area(s) (`engine`, `panel`, `shared`, `db`,
     `infra`, `firmware`).
   - **Priority** (Urgent/High/Medium/Low), with a short reason.

   **For a capture**, derive the story from its «Qué», which quotes the user, and its «Evidencia». Do
   not ask the user to describe the need again: they said what they needed when they captured it, and
   asking again is the interruption `/capture` exists to avoid. Show your wording so they can correct
   it. Keep the type, priority and epic the classification gave it; propose an area label only if it
   has none. Check it against the source document like any other story: a capture is written mid-work,
   so it may lean on terms or decisions that are not there.

   Keep each story to an observable behaviour that gets reviewed at once in one PR. If an idea is
   clearly bigger, propose splitting it now. That is cheaper than discovering it when refining. A capture that is too big
   becomes the first of the split stories, and the rest are new ones under the same epic.

3. **Human gate.** Show the proposal and wait for the user to validate, edit or drop each story.
   Nothing goes to Linear without explicit approval, because every story written here becomes work
   that someone will plan around.

4. **Write to Linear.** The `description` is [`assets/story.md`](assets/story.md) filled in. This skill
   owns the **Historia**, **Non-goals** and **Contexto** sections; `/refine-story` adds its own later
   without rewriting these, so keep the headings exactly as they are.
   - **New story:** `save_issue` without `id`: `team` and `project` Mood Table, `parentId` the epic,
     `state` Backlog, no `estimate`, and the approved `priority` and `labels`. No Contexto section.
   - **Capture:** `save_issue` with its `id`: the new `description`, plus the `title` if it changed
     and the area label if you added one (`addLabels`, so the type stays). Do not change its state,
     epic or priority: the classification already set them. Its old description goes under
     **Contexto** word for word, with two exceptions: drop the «Clasificación sugerida», which the
     classification already settled, and move its headings down one level (`## Qué` → `### Qué`) so
     they stay inside Contexto. That evidence is what `/refine-story` will need, and the history of the capture should
     not depend on Linear's edit log.

5. **Close.** List the stories with their IDs and links and point to the next step:
   `/refine-story <id>`.
