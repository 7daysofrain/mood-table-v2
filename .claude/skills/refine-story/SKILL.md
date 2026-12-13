---
name: refine-story
description: Refine a Mood Table user story that is in Backlog in Linear, up to Todo. The AI writes the happy path in GIVEN/WHEN/THEN and shows it at a brief first gate; the poke-holes subagent then finds gaps on its own and the AI chooses the criteria; it adds the DoD by type and the technical context; a blind verify-story subagent says whether the story has flaws, should be split or is ready, and sets its talla; a brief final gate, and the story is saved in Todo. Second step of the create-story → refine-story flow.
argument-hint: <story-id>
disable-model-invocation: true
---

# Refine story

Second step of the flow **`/create-story` → `/refine-story`**. The AI writes and the user approves, at
two short gates (D144 in `docs/idea-mood-table.md`). This is a one-person project: the user reads
short text and skips long text, so every gate is a handful of one-line bullets, with the detail
available on request. What the user adds is judgement on the behaviour; the fresh eyes come from two
subagents that never see this conversation: `poke-holes` looks for what the story takes for granted,
and `verify-story` gives the last careful read before the story leaves for implementation. There are
no numbers anywhere (no estimate, no count of criteria): a story is judged by its content.

Input: `$ARGUMENTS` = story ID.

## Language

Instructions here are in English, but **talk to the user in Spanish and write all Linear content in
Spanish**, using the glossary of the epic's source document.

## Steps

1. **Load context.**
   - The story (`get_issue`). If it carries the **`Spike`** label, stop: a spike is a question with a
     timebox, not a behaviour, and it has its own lane (`docs/instructions/workflow.md` §7). Point to
     `/create-spike <id>` and do nothing else: no happy path, no subagent, nothing written to Linear.
   - Its epic (`get_issue`).
   - `docs/instructions/workflow.md` §3 (the table of source documents) and §5 (rules for agents).
   - The epic's source document: the prefix of the epic's title (`H1`, `PB`…) says which one, and the
     table says where each part lives. Read through it, never by a section number you remember: the
     story it comes from (H#/S#, or BH#), its expectations, assumptions and constraints, open
     questions and glossary.
   - If the story came from a capture, `/create-story` left the capture's text in a **Contexto**
     section at the end: it is evidence of what the user asked for.

2. **Write the happy path.** One scenario in GIVEN/WHEN/THEN, built from the Como/quiero/para, the
   non-goals, the story's expectations in the source document and, if there is one, the Contexto.
   Write only behaviour that has evidence there; whatever you had to fill in is marked *(asumido)*,
   never slipped in. Apply this checklist (course 11.2), here and to every criterion later:
   - one `When` per scenario;
   - domain language: glossary terms, no UI steps (clicks, buttons) and no technical details
     (endpoints, tables). The scenario must survive a redesign of the panel or the API;
   - an observable, verifiable `Then`;
   - if several cases share a structure, a `Scenario Outline` with `Examples`.

3. **Gate 1 (brief).** Show the scenario and, below it, two short lists of one-line bullets:
   - **Asumido:** each thing you filled in without evidence.
   - **Mira esto:** what the user should look at: a choice you made between two readings of the
     story, an open question of the source document it touches, or a sign that the story is bigger
     than one PR.

   Nothing else, and offer the reasoning only if the user asks. Wait for approval. If the user
   corrects something, apply it and show only what changed, until they approve.

4. **Poke-holes (subagent, automatic).** Launch the **`poke-holes`** subagent with only the story ID,
   the Como/quiero/para and the non-goals. Not the happy path and not this conversation: you wrote
   the happy path, so it carries your reading of the story, and the subagent is worth something only
   because it has not seen that reading. It returns candidate criteria and out-of-criteria notes,
   each with its origin and impact, with no cap.

5. **Choose the criteria (you, no gate).** The criteria are the approved happy path plus the
   candidates worth keeping. Keep a candidate when it is:
   - a real case the epic's user would meet in normal use;
   - observable from outside, without looking at the code;
   - free of technical context (that goes to the technical context or the spec);
   - not a far-fetched extreme, unless ignoring it would cause real damage (the user would lose
     their state, the light would fail in front of an audience, a PR would be merged with problems).

   Drop the ones the happy path or the non-goals already answer. There is no number of criteria to
   reach or to stay under: a story needs as many as its behaviour has, and if that looks like a lot,
   it is a sign for `verify-story` to judge, not a reason to cut. Write each kept one in GWT with the
   checklist of step 2, marking *(asumido)* anything without evidence.

   Route the out-of-criteria notes: `dependencia` → a relation in Linear (`blockedBy`) or the
   technical context; `non-goal` → the Non-goals section; `→ <ID> §<n>` → an open question of that
   source document, proposed to the user at gate 2 rather than answered by you; `spec` → the technical
   context, as a question for the OpenSpec change. A discarded candidate that is really a decision for
   the source document's user (the DJ, or the maintainer in PB) goes the same way as `→ <ID> §<n>`.
   If the source document already answers one of these questions (a resolved open question, a
   glossary entry), it is not open: say at gate 2 where it is answered, in one line, instead of
   proposing it. Settling it silently would hide a decision the user never saw.

6. **Definition of Done.** Read [`assets/dod.md`](assets/dod.md) and copy **verbatim** the block that
   matches the story's **Tipo** label. The block is already in Spanish because it goes straight into
   Linear. Copying it without paraphrasing keeps every story's DoD identical for the same type.

7. **Technical context.** Put it at the end of the description, because it is for the implementing
   agent, not for the product reading. Include:
   - the design documents in `docs/` that apply, with their section (e.g. `docs/arquitectura.md` §2
     components, `docs/modelo-de-datos.md`, `docs/api.md`);
   - the `spec` notes, as questions for the OpenSpec change;
   - the placeholder `OpenSpec change: openspec/changes/<id> (pendiente)`.

   If the story came from a capture, the decisions, documents and PRs its Contexto cites usually
   belong here, as links, not copied.

8. **Build the draft and verify it (subagent, automatic).** Build the new description: keep the
   **Historia** and **Non-goals** sections written by `/create-story` as they are (Non-goals plus any
   routed in step 5), and replace the *pendiente* placeholder with the sections in
   [`assets/refinement.md`](assets/refinement.md). Final order: Historia · Criterios de aceptación ·
   Non-goals · Definition of Done · Contexto técnico · Contexto. **Contexto** only exists when the
   story came from a capture: keep it last and word for word, because it is the record of what the
   user asked for and why, and nothing else keeps it.

   Leave out of the draft you pass the `**Talla (IA):**` line, if the story has one (older stories got
   it from `/create-story`): the subagent sets the size from the content, and an earlier guess would
   anchor it. Then launch a `general-purpose` subagent with model `sonnet` whose prompt is exactly:

   ```
   Read .claude/skills/refine-story/references/verify-story.md and follow it exactly.

   Historia: <story ID> · Etiquetas: <its labels>

   Borrador:
   <the full draft description>
   ```

   Nothing else: not this conversation, not the poke-holes output, not your opinion of the story. It
   is blind on purpose, so it does not share your reading. It is not a named subagent because only
   this skill uses it, and a session in a worktree would not find a named subagent that only exists
   on the worktree's branch (the same reason as `/capture`'s capturer, D112). It returns a verdict
   (lista, con fallos or partir), the talla and, when they apply, the fallos or the proposed split.

9. **Gate 2 (final, brief).** If the verdict is **partir**, show only the verdict and the proposed
   stories, then stop: the criteria would be rewritten in the new stories, so listing them is noise.
   Nothing is saved, and the user creates the new stories with `/create-story` and refines each one.
   Otherwise, show, in one-line bullets:
   - each criterion by its scenario title;
   - the non-goals added, and the relations and open questions you propose;
   - the verdict of `verify-story`, with its fallos or its split, and the talla.

   Offer the full description only if the user asks. Then:
   - **lista**: wait for approval.
   - **con fallos**: say which ones you would fix and how, in one line each, and let the user decide
     (fix them, or approve as is).

   If the user changes anything at this gate (including fixing a fallo), apply it and run step 8's
   subagent again on the new draft, once per change, and show its new verdict. Nothing is written to
   Linear before the user approves.

10. **Save to Linear.**
    - Put the talla in the Historia section as `**Talla (IA):** <talla> · <motivo>`, replacing the
      line if the story already has one (older stories got it from `/create-story`); if not, add it
      after the `**Épica:**` line.
    - `save_issue` with the story `id`: the new description, `state` Todo, and the approved
      `blockedBy` relations, if any. No tasks: they are the sections of the change's `tasks.md`
      (`docs/instructions/workflow.md` §2), and no estimate.
    - Add any approved open question to its source document only if the user asks you to now;
      otherwise list it in your closing message.
    - Close by pointing to the next step: a branch from `main` with the story's ID and
      `/opsx:explore` or `/opsx:propose` (`docs/instructions/workflow.md` §4).
