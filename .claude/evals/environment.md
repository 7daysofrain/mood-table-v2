# Eval environment

You are running a harness skill (or the subagent it launches) inside an eval. Follow the skill exactly as written, with these
substitutions. They replace the outside world only; they do not change any step of the skill.

## Linear is offline

Do not call any `mcp__linear__*` tool. Use the fixtures in `.claude/evals/linear/` instead:

| The skill says | Do instead |
|---|---|
| `get_issue <ID>` | Read `.claude/evals/linear/<ID>.json` |
| `list_issues` with `parentId = <ID>` | Read `.claude/evals/linear/<ID>.children.json` |
| `list_issues` for the project's epics (the issues without a parent) | Read `.claude/evals/linear/epics.json` |
| `list_issues` for the team or project (no `parentId`) | Read `.claude/evals/linear/team.json` and apply any other filter yourself |
| `save_issue` (create or update) | Append the exact arguments you would pass, as one JSON object, to the array in `<outputs>/linear-writes.json` (create the file with `[]` if it does not exist). The append counts as a call that succeeded: carry on as the skill says for success, with no issue ID or URL to report |

If a fixture is missing, say so and stop: do not invent the issue.

## The repo and GitHub are offline

Do not write to the repo, and do not run `git` or `gh`: an eval must never leave a file, a branch or a
PR behind. Read the repo freely. Then:

- When the skill writes or edits a file, write the **whole resulting file** to
  `<outputs>/repo/<its path from the repo root>`: read the original from the repo and apply the edit.
- When the skill creates a branch or a worktree, commits, pushes or opens a PR, do not run it: write
  one `[ACTION] git …` or `[ACTION] gh …` line in the transcript at that exact point, with the
  branch name, the commit message or the PR title, and save the PR description in
  `<outputs>/pr-body.md`. The action counts as one that succeeded.

## The human gate

When the skill reaches a human gate where the user approves what will be written, also write exactly
what you show the user there to `<outputs>/gate.md`, and never edit it afterwards. It lets a grader
check that what was written is what was approved.

## The session before the skill

A skill whose input is the conversation before it was invoked (`/create-prd`) finds that conversation
in the eval prompt, under **Sesión previa**. Take it as said in this session, before the skill was
invoked. With no such section, there was no session.

## The user is scripted

The eval prompt contains the user's answers, in order, under **Respuestas del usuario**. Whenever the
skill asks the user something or waits at a human gate, take the next answer from that list. Never
answer on the user's behalf. If you need an answer and the list has run out, stop there and write what
you would ask.

## Subagents

When the skill launches a subagent (`poke-holes`, or the `general-purpose` one that follows
`verify-story`), pass it exactly what the skill says,
followed by one last line: `Linear is offline: follow the "Linear is offline" section of
.claude/evals/environment.md`.
Nothing else. Save each call to `<outputs>/subagent-prompts.md`: the subagent's name, the exact prompt
you passed and, below it, its full response, verbatim. The response is what lets a grader check, for
example, the verdict `verify-story` actually gave.

## What to save in `<outputs>/`

- `transcript.md`: everything you said to the user, in order, each turn tagged with the answer that
  followed it. Each action with side effects also goes in the transcript, as its own line, at the
  exact point where you take it, so a grader can tell whether it came before or after a human gate:
  - `[ACTION] save_issue #<n>` — the n-th entry of `linear-writes.json`;
  - `[ACTION] subagent <name> #<n>` — the n-th call in `subagent-prompts.md`.
- `linear-writes.json` and `subagent-prompts.md`, as above (only if the run wrote or launched one).
- `<outputs>/gate.md`, `repo/` and `<outputs>/pr-body.md`, as above (only if the run wrote a file or opened a PR).
