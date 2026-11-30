# Evals of the harness skills

Evals for the story skills (`/create-story`, `/refine-story`, `/estimate-story`), for `/create-spike`
and for `/capture`,
run with skill-creator. Each skill keeps its own cases in `.claude/skills/<skill>/evals/evals.json`;
this folder holds what they share. The cases of `/capture` test the subagent it launches: their prompt
is the text the skill hands it, so for them `with_skill` reads `.claude/skills/capture/references/capturer.md`
instead of the `SKILL.md`, exactly as the skill's `general-purpose` subagent does. They need no fixture, because the subagent reads nothing from Linear.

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
  `estimator` or `poke-holes` the same session still launches the old one. Run the evals in a new
  session; if that is not possible, have each run launch a `general-purpose` subagent with the
  subagent's `model` that reads its file and follows it, and note it in the results (`MOO-71`).
  In a worktree under `.claude/worktrees/`, a new session takes its skills from the worktree but its
  subagents from the main checkout: a subagent that only exists on the worktree's branch is not found
  (`Agent type '<name>' not found`) until it reaches the main checkout's branch (`MOO-149`).

## Validating the skills' form

skill-creator's `scripts/quick_validate.py` checks the portable Agent Skills spec (what claude.ai and
the API accept on upload), which allows only six frontmatter keys. Our three skills also use two keys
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
| `team.json` | The team's stories (`list_issues` without `parentId`); the same ones as above | estimator |
| `MOO-22.json` | Story in Backlog, not refined | refine-story, estimate-story |
| `MOO-14.json` | Refined story, **before** estimation (see below) | estimate-story |
| `MOO-14.children.json` | Its tasks MOO-19, MOO-20, MOO-21 | estimate-story |
| `MOO-901.json` | **Synthetic**: a story under H1 that is far too big (fails INVEST) | refine-story |
| `MOO-67.json` | Epic PB, the technical epic whose source document is `docs/pr-babysitter.md` (snapshot of 2026-10-23) | create-story, create-spike |
| `MOO-67.children.json` | Sub-issues of MOO-67: only its *chores*, no story yet | create-story, poke-holes |
| `MOO-902.json` | **Synthetic**: BH1 as a PB story in Backlog, not refined | refine-story |
| `MOO-903.json` | **Synthetic**: BH2 as a refined PB story, before estimation | estimate-story |
| `MOO-903.children.json` | **Synthetic**: its tasks MOO-904 and MOO-905 | estimate-story |
| `MOO-142.json` | Epic S3 (snapshot of 2026-11-12) | refine-story |
| `MOO-138.json` | Spike under S3 in Backlog, created before the spike lane (snapshot of 2026-11-12) | refine-story |
| `MOO-906.json` | **Synthetic**: a spike under S3 already shaped by `/create-spike`, in Todo with its timebox | estimate-story |
| `MOO-120.json` | Spike under PB in Backlog, half shaped before the spike lane (snapshot of 2026-11-12) | create-spike |
| `MOO-907.json` | **Synthetic**: a capture accepted as Spike under PB, in Backlog with its «Clasificación sugerida» | create-spike, create-story |
| `MOO-908.json` | **Synthetic**: a capture accepted as Feature under PB (BH5), in Backlog with its «Clasificación sugerida» | create-story |
| `MOO-909.json` | **Synthetic**: MOO-908 once `/create-story` completed it: a PB story in Backlog, not refined, with the capture in its Contexto | refine-story |

IDs from `MOO-900` up are synthetic: no real issue has them, so a fixture can never be mistaken for a
snapshot.

`MOO-14.json` is the real issue rolled back to the moment before `/estimate-story`: state Backlog, no
`estimate`, and without the `**Estimación:**` line. It appears unestimated in the lists too
(`MOO-5.children.json`, `team.json`): the `estimator` calibrates against the estimated stories, and
would otherwise read the real card.

The repo, though, is ahead of the fixtures: `readme.md` §5-§6 records MOO-14's estimate, and so do
`estimate-story`'s `evals.json` (the user's scripted cards) and the runs in `workspace/`. The
`estimator` must not find it, nor MOO-903's scripted card. The assertion «El estimator juega a
ciegas» of every case that launches it checks this through the `Fuentes:` line of its answer
(`MOO-71`); it can only judge what the estimator reports.

In every fixture, the MCP's `<issue id=… href=…>MOO-n</issue>` links are flattened to the plain
`MOO-n`, and fields the skills do not read (UUIDs, URLs, timestamps, state history) are left out.
Everything else is verbatim.
