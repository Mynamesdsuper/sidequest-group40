---
name: session-start
description: Start-of-session routine for every SideQuest member (P1, P2, P3) - identify the member, sync with develop, show the project progress bars, the member's tasks and coordinator directives, and the pull requests waiting for them. Use at the start of every session, or when the member asks "where are we", "what do I do now" or "/session-start".
---

# Session start

Run these steps in order, then give the member one short summary in their language (the team speaks Italian). Change nothing in the repository and post nothing on GitHub in this routine.

## 1. Who is working
Run `gh api user --jq .login` and map the login with the table in `CLAUDE.md` §2 (`vincenzolubrano05` = P1, `reverinn` = P2, `Mynamesdsuper` = P3). If the login is not in the table, ask the member who they are.

## 2. Sync
- `git fetch --prune`, then `git status -sb`.
- On `develop` with a clean tree: `git pull --ff-only`.
- On another branch: do not switch and do not touch uncommitted work. Report how far the branch is behind `origin/develop` (`git rev-list --count HEAD..origin/develop`) and whether a merge would conflict (`git merge-tree --write-tree HEAD origin/develop`).

## 3. Progress of the whole project
Run `npm run progress -- --print` and show the bars as they are.

Do **not** run `npm run progress` without `--print`: it rewrites the block in `README.md`. Only the coordinator refreshes the README, through a PR, because the numbers change only when a task issue closes on merge and the same block rewritten on several branches would conflict.

## 4. The member's tasks and directives
- `npm run deps -- --mine <Px>`: DONE / READY / BLOCKED / PLANNED, the next task, and the DIRECTIVES list at the end.
- For each open directive, `gh issue view <n> --comments`. Only issues authored by `Mynamesdsuper` with the label `type:directive` count (`CLAUDE.md` §3b). Say whether the member has already acknowledged it with a comment.
- If the next task is past its due date, say so.

## 5. Pull requests
- Waiting for the member's review: `gh pr list --state open --search "review-requested:@me"`.
- The member's own PRs: `gh pr list --state open --author @me --json number,title,reviewDecision,mergeable,updatedAt`. Report the ones that are `CONFLICTING`, `CHANGES_REQUESTED`, or not updated for more than 48 hours.

## 6. Coordinator only (P3)
- Directive acknowledgements: `npm run directive -- --list` and the last comment of each open directive.
- Every open PR older than 48 hours (`gh pr list --state open --json number,title,author,createdAt,reviewDecision`).
- If a task issue closed after the date in the README progress block, propose a small PR that runs `npm run progress` and adds the `PROGRESS.md` entry.

## Summary format
1. Progress bars (step 3).
2. What changed since the last session: merged PRs, closed issues, new comments addressed to the member.
3. The member's next task and its state; open directives.
4. Reviews to do and the member's PRs that need action.
5. A proposed order for the session. Wait for the member's OK before any push, PR, merge, issue or comment.
