---
name: parallel-implement
description: Split a ready implementation plan between parallel agents, each in its own worktree and branch, then trial-merge the parts to check they fit, optionally opening one PR per part. Use when asked to implement a plan in parallel, split a plan between agents, or /parallel-implement.
---

# Parallel implement

Input: a plan. It may name the agents, a commit plan and a merge plan. Follow them when given.

The starting branch is the current branch (`git branch --show-current`). Call it `<base>`.

## Steps

1. **Shared layer.** Find the thinnest shared part that lets the other parts work without knowing each other: interfaces, types, stubs, shared fixtures. Nothing more.
   Implement it on `<base>`, run checks, fix, commit (`commit` skill).
2. **Split.** Use the agents named in the plan. If none are named, group the rest into at most 3 independent parts. Mark each part `standard` or `hard` (see "Models"). Before starting, tell the user the split and the marks in a few lines.
   If the work is too small to split, say so and do it in one agent.
3. **Run authors in parallel.** One `Agent` call per part, all in one message, with `isolation: "worktree"`. Give each author the prompt from "Author task" below.
4. **Review loop.** For each part, as soon as its author returns (parts run in parallel):
   1. Spawn a fresh reviewer that has not seen the code (see "Reviewer task").
   2. Send the findings to the author with `SendMessage`. The author fixes, runs checks, commits, and returns.
   3. Send the reviewer a second round with `SendMessage`: check that the findings are fixed and nothing new broke.
   4. Stop after this second round. Do not start a third. Remaining findings go to the report.
5. **Trial merge.** Create a temporary branch `<base>-integration` from `<base>`. Merge each part branch into it with `git merge --no-ff <branch>`, in the order from the merge plan, if one is given.
   On a conflict where the right result is not obvious: `git merge --abort`, skip that branch, and report it.
6. **Check integration.** Run the checks and one review on `<base>-integration`. Do not fix anything here. Report findings under "Incompatibility" with the part they belong to.
7. **Clean up.** Switch back to `<base>`. Delete `<base>-integration`. Remove the worktrees (`git worktree remove <path>`). Keep the part branches.
8. **Report** (format below).

Part branches stay unmerged. The user reviews and merges them, one PR per part into `<base>`.
If the plan explicitly asks to merge, merge the part branches into `<base>` instead of the trial merge.

## Push and PR

Only if the plan or the user explicitly asks. Otherwise never push.

1. Push `<base>` and each part branch.
2. Open one PR per part into `<base>` with `gh pr create --base <base> --head <part branch>`.
3. PR description, in plain English:
   - one or two lines on what the part does,
   - the report for this part, including integration findings for this part.

If `gh` is missing or not logged in, stop and tell the user to run `brew install gh` and `gh auth login`.

## Models and effort

Pick by difficulty, not size. If the plan names a model or effort for a part, use it.

- Shared layer and split: done by you (the main agent).
- Author, `standard` part: `model: "sonnet"`, no `effort`.
- Author, `hard` part (tricky algorithms, e.g. sensor processing, gesture recognition): `model: "opus"`, `effort: "high"`.
- Reviewer: `model: "opus"`, `effort: "high"`.

Do not use `xhigh` or `max`.

## Checks

- `mobile/`: `npm run check`
- `desktop/`: `make test`, `go vet ./...`

## Author task

Each author gets: the plan, its part only, the shared layer commit, `<base>`, and these rules:

1. Create a branch `<base>-<part>` (short kebab-case part name) in your worktree.
2. Implement your part. Do not change the shared layer. If you need to change it, stop and report it as a decision.
   If existing code forces a worse solution (workaround, duplication, awkward shape), do not refactor it. Note it for the report.
3. Run the checks and fix the failures.
4. Commit with the `commit` skill rules, following the commit plan if one is given. Use the `[<base>]` prefix, not your branch name.
5. Return: branch name, worktree path, commits (`git log --oneline <base>..`), check status, and a report in the format below.

When you get review findings: fix them, run checks, commit (fixups to earlier commits where it fits), and return the same way. If a fix needs a human decision or breaks something else, do not force it. Put it in the report.

## Reviewer task

The reviewer gets only: the plan for this part, the worktree path, the branch and `<base>`. Not the author's notes.

- Review `git diff <base>...<branch>` with the `caveman-review` skill. If the skill is not available, review it yourself: correctness bugs, plan mismatch, unclear code.
- Do not edit files. Return findings only, one line each with `file:line`.
- Second round: check that each finding is fixed and the fixes broke nothing. Return only what is still open.

## Report

Very short. One line per item. Omit empty sections.

```
Decisions – unclear spots or choices that need a human
Errors – check or review findings still failing
Problems – fixes that failed or broke something else
Incompatibility – parts that do not fit together in the trial merge, and existing code that forced a worse implementation (what to change earlier so it would be better)
```
