# Evals of the harness skills

Evals for the story skills (`/create-story`, `/refine-story`), for `/create-prd`, `/create-spike` and
`/capture`, run with skill-creator. Each skill keeps its own cases in `.claude/skills/<skill>/evals/evals.json`;
this folder holds what they share. The cases of `/capture` test the subagent it launches: their prompt
is the text the skill hands it, so for them `with_skill` reads `.claude/skills/capture/references/capturer.md`
instead of the `SKILL.md`, exactly as the skill's `general-purpose` subagent does. They need no fixture, because the subagent reads nothing from Linear. The cases of `/refine-story`
named `verify-story-*` work the same way for its `verify-story` subagent: their prompt is the draft the
skill hands it, and `with_skill` reads `.claude/skills/refine-story/references/verify-story.md`.

| Path | Contents | In git |
|---|---|---|
| `environment.md` | Instructions every eval run follows: Linear is replaced by the fixtures | Yes |
| `linear/` | Frozen snapshots of Linear issues, in the shape the Linear MCP returns them | Yes |
| `workspace/<skill>/` | skill-creator runs (`iteration-N/…`, benchmark, viewer) | No |

The workspace lives here and not next to the skill (skill-creator's default) because a run may copy
the skill, `SKILL.md` included, into it; under `.claude/skills/` that copy could be loaded as a skill.

## Running the evals

Follow skill-creator's "Running and evaluating test cases", with two adjustments for this repo:

- **Runs:** one subagent per case and configuration (`with_skill` reads `.claude/skills/<skill>/SKILL.md`;
  `without_skill` must not read `.claude/skills/` or `.claude/agents/`). Both read `environment.md`,
  and their outputs directory is the `<outputs>` it mentions.
- **Layout:** skill-creator's two scripts expect different shapes, so use one that satisfies both:

  ```
  workspace/<skill>/iteration-N/
  ├── benchmark.json · benchmark.md · review.html
  └── eval-<id>-<name>/
      ├── eval_metadata.json
      └── with_skill/ · without_skill/
          ├── eval_metadata.json      # copy: the viewer only looks here or in run-1/
          └── run-1/
              ├── outputs/            # transcript.md, linear-writes.json, subagent-prompts.md
              ├── grading.json        # expectations[]: text, passed, evidence
              └── timing.json
  ```

  `aggregate_benchmark` needs `eval-*/<config>/run-*/`; `generate_review.py` shows "No prompt found"
  unless `eval_metadata.json` sits in `<config>/` or `run-1/`.
- **Viewer:** `generate_review.py … --static <workspace>/iteration-N/review.html`, so no server stays up.
- **Changed subagent:** Claude Code loads `.claude/agents/` when the session starts, so after editing
  `poke-holes` the same session still launches the old one. Run the evals in a new
  session; if that is not possible, have each run launch a `general-purpose` subagent with the
  subagent's `model` that reads its file and follows it, and note it in the results (`MOO-71`).
  In a worktree under `.claude/worktrees/`, a new session takes its skills from the worktree but its
  subagents from the main checkout: a subagent that only exists on the worktree's branch is not found
  (`Agent type '<name>' not found`) until it reaches the main checkout's branch (`MOO-149`).

## Validating the skills' form

skill-creator's `scripts/quick_validate.py` checks the portable Agent Skills spec (what claude.ai and
the API accept on upload), which allows only six frontmatter keys. The story skills also use two keys
that are **Claude Code's own** and documented: `argument-hint` (the autocomplete hint) and
`disable-model-invocation` (the skills only run when the user types them, so the model never writes to
Linear on its own). The validator rejects both; that is expected, and they must stay.

To check everything else, validate a copy without those two lines:

```bash
rm -rf /tmp/qv-<skill> && cp -R .claude/skills/<skill> /tmp/qv-<skill>   # fresh copy, never nested
sed -i.bak '/^argument-hint:/d;/^disable-model-invocation:/d' /tmp/qv-<skill>/SKILL.md   # BSD and GNU sed
python -m scripts.quick_validate /tmp/qv-<skill>   # from the skill-creator folder; needs PyYAML
```

Baseline (2026-10-23): the three pass ("Skill is valid!"), with `SKILL.md` between 55 and 114 lines.

## Fixtures

Snapshots taken from Linear on 2026-10-07. They are frozen on purpose: an eval must give the same
input every time, and the real issues keep changing.

| File | Issue | Used by |
|---|---|---|
| `MOO-5.json` | Epic H1 | create-story, refine-story, create-spike |
| `MOO-5.children.json` | Sub-issues of MOO-5 (`list_issues` with `parentId`) | create-story, poke-holes, create-spike |
| `epics.json` | The project's 11 epics, taken from `list_issues` on 2026-12-13 and kept to the parentless issues whose title starts with an epic ID (captures and loose tasks without a parent left out) | create-prd |
| `team.json` | The team's stories (`list_issues` without `parentId`); the same ones as above | any skill that lists the team |
| `MOO-22.json` | Story in Backlog, not refined | refine-story, create-story |
| `MOO-14.json` | A refined sibling of MOO-22, without its estimate | any skill that reads a sibling of MOO-22 |
| `MOO-901.json` | **Synthetic**: a story under H1 that is far too big (verify-story should split it) | refine-story |
| `MOO-67.json` | Epic PB, the technical epic whose source document is `docs/pr-babysitter.md` (snapshot of 2026-10-23) | create-story, create-spike |
| `MOO-67.children.json` | Sub-issues of MOO-67: only its *chores*, no story yet | create-story, poke-holes |
| `MOO-902.json` | **Synthetic**: BH1 as a PB story in Backlog, not refined | refine-story |
| `MOO-142.json` | Epic S3 (snapshot of 2026-11-12) | refine-story |
| `MOO-138.json` | Spike under S3 in Backlog, created before the spike lane (snapshot of 2026-11-12) | refine-story |
| `MOO-120.json` | Spike under PB in Backlog, half shaped before the spike lane (snapshot of 2026-11-12) | create-spike |
| `MOO-907.json` | **Synthetic**: a capture accepted as Spike under PB, in Backlog with its «Clasificación sugerida» | create-spike, create-story |
| `MOO-908.json` | **Synthetic**: a capture accepted as Feature under PB (BH5), in Backlog with its «Clasificación sugerida» | create-story |
| `MOO-909.json` | **Synthetic**: MOO-908 once `/create-story` completed it: a PB story in Backlog, not refined, with the capture in its Contexto | refine-story |
| `MOO-910.json` | **Synthetic**: a capture still in Triage, with no type or epic, that the session decides is a new epic (Traktor F1, PRD §5.3) | create-prd |
| `MOO-220.json` | Epic FS, a technical epic without a source document whose tasks hang without stories (snapshot of 2026-12-13) | create-story, create-spike |
| `MOO-220.children.json` | Sub-issues of MOO-220: its *chores* | create-spike |

IDs from `MOO-900` up are synthetic: no real issue has them, so a fixture can never be mistaken for a
snapshot.

In every fixture, the MCP's `<issue id=… href=…>MOO-n</issue>` links are flattened to the plain
`MOO-n`, and fields the skills do not read (UUIDs, URLs, timestamps, state history) are left out.
Everything else is verbatim.
