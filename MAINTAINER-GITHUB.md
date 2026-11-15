# Maintainer guide: publishing FluxTools

## Publish your copy on GitHub

> [!CAUTION]
> **Do not upload the complete original Drive folder unchanged.** It contains private deployment/runtime material. `.gitignore` is a first filter, not a secret scanner or a Git-history cleaner. Complete the source/history/personal-data review before making anything public.

### 1 · Download and prepare a release folder

Download the original project folder from Drive and extract it while preserving its directory structure. Keep the original private deployment and its matching database/encryption keys backed up separately. Work from a release copy for publication.

The root `.gitignore` excludes common `.env` files, credentials, databases, runtime tokens, uploads, dependencies and backups from new commits. Review excluded paths and any hardcoded credentials in source, tests, sample data, docs and assets. Review `.env.example` files too—examples must not contain real secrets.

If this folder already contains `.git`, inspect its remotes and complete history before publishing. Do not delete or rewrite an existing repository blindly. If secrets were previously committed, removing the current file is insufficient; rotate affected credentials and clean the reviewed history in coordination with the deployment owner.

### 2 · Authenticate without pasting a token

Install Git and [GitHub CLI](https://cli.github.com/), then use its browser flow:

```bash
git --version
gh --version
gh auth login
```

Choose GitHub.com, HTTPS, and browser authentication when prompted. Follow the CLI instructions locally. Never paste tokens into README files, Git remote URLs, chat messages or screenshots.

### 3 · Initialize and inspect

For a new release folder without an existing Git repository:

```bash
git init
git branch -M main
git status --short --untracked-files=all
git add --dry-run .
```

Review the proposed files before staging. If a repository already exists, also inspect:

```bash
git remote -v
git ls-files
```

If a private file is already tracked, `.gitignore` will not untrack it. Remove only specific reviewed paths from the index with `git rm --cached <specific-file>`; this keeps the local file. Do not run a broad removal command blindly. Use a secret scanner such as Gitleaks in addition to manual review.

### 4 · Stage, review and commit

Only after your review passes:

```bash
git add .
git diff --cached --name-only
git diff --cached --stat
# Inspect the actual staged changes locally too:
git diff --cached

git commit -m "Document FluxTools and prepare reviewed project source"
```

Do not share staged output if it exposes secrets. Choose a suitable project license and review third-party/asset obligations before calling the project open source.

### 5 · Create a private GitHub repository first

For a new repository name not already in use:

```bash
gh repo create fluxtools --private --source=. --remote=origin --push
```

This example assumes there is no existing `origin` remote. If GitHub reports a conflict, inspect the repository/remotes instead of overwriting them or retrying blindly.

Open the repository and verify:

- The README renders and all three screenshots load.
- No secrets, database files, user documents or sensitive test data are visible.
- GitHub secret-scanning findings, where available, have been reviewed.
- Installation/status instructions match the actual code.
- Remaining localhost limitations are clear.

**Keep it private until cleanup, licensing and release tests pass.** When ready, change visibility in the repository's Settings → General → Danger Zone after reviewing GitHub's warning. A private repository can still expose secrets to collaborators; it is not a substitute for cleanup.

---


This guide is for the repository owner, not application users. Keep the release private until source/history cleanup passes.
