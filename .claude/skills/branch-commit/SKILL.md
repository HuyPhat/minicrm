---
name: branch-commit
description: Create a new git branch and commit the current changes to it. Use whenever the user asks to branch and commit, "commit this on a new branch", "save my changes to a branch", or wants a branch name and commit for finished work, even if they don't name this skill. Local only; it never pushes or merges.
---

# Branch and commit

Put the current uncommitted changes on a new local branch, in a commit that is easy to review.

## 1. Look first

```bash
git status --short --untracked-files=all
git branch --show-current
git log --oneline -5
```

Read the changes (`git diff`, `git diff --staged`, and any new files) so the branch name and message describe what actually changed.

Do not open or diff `.env` files (`.env.example` is fine) or anything in `secrets/`. If such a file appears in `git status`, it is not being ignored: leave it unstaged, tell the user, and suggest a `.gitignore` entry.

## 2. Stop and ask if

- There is nothing to commit. Say so and stop.
- The repository has no commits yet. A branch created now would leave no base branch to merge into, so suggest making the first commit on the current branch.
- A merge or rebase is in progress, or there are conflicts.
- The changes cover unrelated concerns. Propose one commit per concern and let the user choose.
- You are already on a branch other than `staging`. Ask whether to commit here or branch from here, since a new branch would include this branch's commits.

## 3. Name the branch and write the message

- Branch: `<type>/<short-kebab-description>`, where type is `feat`, `fix`, `docs`, `test`, `refactor` or `chore`. Example: `feat/contacts-api`.
- Message: `<type>: <what changed, imperative>`. Example: `feat: add contacts list and create endpoints`. Add a body only when the reason isn't obvious.
- If the user gave a name or message, use theirs.

Tell the user the branch name, the files and the message before running anything.

## 4. Create the branch and commit

```bash
git switch -c <branch>              # uncommitted changes come along
git add -- <file> <file>            # name the files; avoid `git add -A`, which can sweep in strays
git diff --staged --name-only       # confirm only the intended files are staged
git commit -m "<message>"
```

If the branch name already exists, ask for another rather than overwriting it. If a commit hook fails, explain why and fix the cause; don't use `--no-verify`.

## 5. Report

Give the branch, the commit hash, the files committed and anything left uncommitted. Offer `git log --oneline -3` as the check: the new commit should be on top.

Don't push, merge, amend or reset. Those are the user's calls.
