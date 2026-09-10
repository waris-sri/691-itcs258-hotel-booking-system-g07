# Branch Protection and Feature Branch Workflow

This document tells you how to send code changes to this repository. Read this document before you push code.

## 1. Rules for the `dev` and `main` branches

You cannot push code directly to `dev` or `main`. The repository has branch protection rules. The rules do these things:

- The rules block direct pushes to `dev` and `main`.
- The rules require a pull request for all changes to `dev` and `main`.
- The rules require the automated build check to pass before you can merge a pull request.
- The rules require one approval from a reviewer before you can merge a pull request.
- The rules block deletion of the `dev` and `main` branches.

## 2. Correct workflow

Follow these steps for all code changes:

1. Create a new feature branch from `dev`.
2. Make your code changes on the feature branch.
3. Push the feature branch to GitHub.
4. Open a pull request. Set the pull request to merge into `dev`.
5. Wait for the automated build check to complete.
6. Ask a reviewer to approve the pull request.
7. Merge the pull request into `dev` after you get approval.
8. A maintainer will merge `dev` into `main` when the team is ready to release.

## 3. How to create a feature branch (Git CLI)

Open a terminal. Go to the repository folder. Then use these commands.

### 3.1 If you have no local changes yet

```bash
git checkout dev
git pull origin dev
git checkout -b feature/your-feature-name
```

### 3.2 If you have uncommitted changes on `dev`

Use this method to move your changes to a new branch.

```bash
git stash
git checkout -b feature/your-feature-name
git stash pop
```

### 3.3 Finally, commit and push your feature branch

```bash
git add .
git commit -m "feat: description of your change"
git push origin feature/your-feature-name
```

After the push, go to GitHub. Open a pull request from your feature branch into `dev`.

## 4. How to create a feature branch (GitHub Desktop)

Follow these steps in GitHub Desktop.

1. Open GitHub Desktop.
2. Select the repository from the list.
3. Select the **Current Branch** menu at the top.
4. Select **dev** as the base branch.
5. Select **Fetch origin** to get the latest changes.
6. Select **New Branch**.
7. Type a name for the branch. Use the format `feature/your-feature-name`.
8. Select **Create Branch**.

GitHub Desktop will switch you to the new branch. Do these steps to save your work:

1. Make your code changes in your editor.
2. Go back to GitHub Desktop. The app will show your changed files.
3. Type a commit message in the **Summary** field.
4. Select **Commit to feature/your-feature-name**.
5. Select **Push origin** to send the branch to GitHub.
6. Select **Create Pull Request**. GitHub Desktop will open the pull request page in your browser.
7. Set the pull request to merge into `dev`.
8. Submit the pull request.

## 5. Branch name format

Use this format for feature branch names:

```
feature/short-description
```

Example: `feature/add-booking-form`

Do not use spaces in branch names. Use hyphens between words.

## 6. Commit message format (Conventional Commits)

Use [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/) for all commit messages.

```
<type>[optional scope]: <description>

[optional body]

[optional footer(s)]
```

### Common types

| Type       | Use for                            |
| ---------- | ---------------------------------- |
| `feat`     | New feature                        |
| `fix`      | Bug fix                            |
| `docs`     | Docs only                          |
| `style`    | Formatting, no code change         |
| `refactor` | Code change, not a fix or feature  |
| `perf`     | Performance improvement            |
| `test`     | Add or fix tests                   |
| `build`    | Build system or dependencies       |
| `ci`       | CI config                          |
| `chore`    | Other changes (no src/test change) |

### Examples

```
feat: add booking form
fix(auth): correct token expiry check
docs: update branching guide
```

### Breaking changes

Add `!` after type/scope, or a `BREAKING CHANGE:` footer.

```
feat!: remove support for old API
```

```
feat: change login response shape

BREAKING CHANGE: response now returns `user` object instead of flat fields.
```

## 7. Summary

| Action                                             | Allowed? |
| -------------------------------------------------- | -------- |
| Push directly to `dev`                             | No       |
| Push directly to `main`                            | No       |
| Push to a feature branch                           | Yes      |
| Open a pull request into `dev`                     | Yes      |
| Merge a pull request without a passing build check | No       |
| Merge a pull request without approval              | No       |
| Delete `dev` or `main`                             | No       |
