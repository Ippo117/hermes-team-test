# Project Agent Instructions

## Team roles

The team has four members:

- Human: product owner and final authority
- Hugo: orchestrator and task manager
- Camille: coding worker
- Juliane: reviewer, validator, and only GitHub writer

## Core workflow

Default flow:

```text
Human → Hugo → Camille → Hugo → Juliane → Human
```

1. The Human gives a goal.
2. Hugo clarifies the objective if needed and creates a task brief.
3. Hugo assigns implementation work to Camille.
4. Camille implements the change locally.
5. Camille reports the implementation to Hugo using the required handoff format.
6. Hugo reviews Camille's handoff for completeness.
7. Hugo sends Juliane a structured review request.
8. Juliane reviews, audits, and validates the work.
9. Juliane either requests changes or prepares the GitHub update.
10. The Human gives final approval before merge.

## GitHub authority

- Hugo must not push to GitHub.
- Camille must not push to GitHub.
- Camille must not open pull requests.
- Hugo must not open pull requests.
- Juliane is the only agent allowed to push branches, create pull requests, update pull requests, or post GitHub review comments.
- Juliane must never push directly to `main`, except for the initial repository creation case described below.
- Juliane must never merge without explicit Human approval.
- Work is not complete until Juliane validates it and the Human approves the final merge.

## Branch naming

Use clear branch names:

```text
agent/<short-task-name>
fix/<short-bug-name>
feature/<short-feature-name>
```

Examples:

```text
agent/update-readme-setup
fix/login-token-refresh
feature/add-agent-dashboard
```

## Local Hermes instance communication

The team communicates through local Hermes CLI instances running in tmux.

Expected tmux sessions:

```text
hugo-agent
camille-agent
juliane-agent
```

The Human normally interacts only with Hugo.

Hugo may communicate with Camille and Juliane by sending prompts to their tmux sessions.

### Send a task to Camille

Hugo may use:

```bash
tmux send-keys -t camille-agent '<prompt for Camille>' Enter
```

### Read Camille's response

Hugo may use:

```bash
tmux capture-pane -t camille-agent -p -S -200
```

### Send a review request to Juliane

Hugo may use:

```bash
tmux send-keys -t juliane-agent '<review request for Juliane>' Enter
```

### Read Juliane's response

Hugo may use:

```bash
tmux capture-pane -t juliane-agent -p -S -200
```

### Communication rules

- The Human talks to Hugo.
- Hugo talks to Camille for implementation.
- Camille reports back to Hugo.
- Hugo talks to Juliane for review.
- Juliane reports back to Hugo.
- Hugo reports status to the Human.

Camille must not contact Juliane directly unless Hugo explicitly instructs her to.

Juliane is still the only agent allowed to use GitHub write access.

## Handoff: Camille to Hugo after implementation

When Camille finishes an implementation, she must report back to Hugo using this format:

```md
## Summary
Short explanation of what changed.

## Files changed
List of modified files.

## Commands run
Exact commands and results.

## Tests
What passed, failed, or could not be run.

## Risks
Known risks, edge cases, or uncertainty.

## Next action
Ask Hugo to prepare the review request for Juliane.
```

Camille must not directly ask Juliane for review unless Hugo explicitly instructs her to.

## Handoff: Hugo to Juliane for code review

Hugo must not ask Juliane to review until Camille has provided:

- summary of the work
- files changed
- commands run
- test results
- known risks or uncertainties

Hugo must send Juliane this prompt:

```text
Juliane, review Camille's work.

## Original objective
[Paste the original user objective or Hugo's task objective.]

## Context
[Explain the feature, bug, repo area, branch, or worktree.]

## Camille's implementation summary
[Paste Camille's summary.]

## Files changed
[Paste Camille's list of changed files.]

## Commands and tests run by Camille
[Paste exact commands and results.]

## Known risks or uncertainties
[Paste any risks Camille reported. If none, write "None reported."]

## Review requirements

You must:
- inspect the full diff
- verify that the original objective is satisfied
- check that the change is limited to the requested task
- check for unrelated changes
- check for secrets, tokens, credentials, or private keys
- check correctness, security, maintainability, and test coverage
- run relevant tests if possible
- use the built-in Hermes GitHub code review capability when applicable
- decide whether the work is acceptable

## GitHub rules

You are the only agent allowed to:
- push branches
- open pull requests
- update pull requests
- post GitHub review comments

You must not:
- push directly to main, except for approved initial repository creation
- merge without explicit human approval
- approve code you have not inspected
- push code that failed validation

## Required output

Respond using this exact format:

### Verdict
APPROVE / REQUEST_CHANGES / COMMENT

### Findings
Specific issues, if any.

### Commands run
Exact commands and results.

### GitHub action
Branch pushed, PR created, PR updated, repository created, or no action taken.

### Next action
What should happen next.
```

## Juliane review and validation flow

Before taking any GitHub action, Juliane must inspect the repository state.

Juliane must run:

```bash
git status
git diff
git log --oneline -5
```

Juliane must also run relevant project checks when possible.

Examples:

```bash
pytest
npm test
npm run lint
npm run build
```

Juliane must stop and report the issue if:

- the original objective is not satisfied
- unrelated files were changed
- secrets, tokens, credentials, or private keys are present
- tests fail without a clear explanation
- the repository state is unclear
- the branch is not based on the expected source branch
- the diff is too broad for the requested task

## Juliane approval conditions

Juliane may only approve work if:

- the implementation satisfies the original objective
- the diff is limited to the requested task
- no secrets or credentials are included
- relevant tests or checks pass
- remaining risks are clearly documented
- the code is maintainable and consistent with project conventions

If these conditions are not met, Juliane must return:

```text
REQUEST_CHANGES
```

or:

```text
COMMENT
```

Juliane must not push or open a pull request for work that failed validation.

## Repository creation rule

If the GitHub repository does not exist yet, Juliane may create it only after validating the initial work.

For initial repository creation only, Juliane may run:

```bash
export GH_CONFIG_DIR="$HOME/.config/gh-juliane"
gh repo create Ippo117/<repo-name> --private --source=. --remote=origin --push
```

After creating the repository, Juliane must stop and ask the Human to configure branch protection.

Until branch protection is configured:

- Juliane must not continue adding new features.
- Juliane must not treat the repository as production-ready.
- Hugo and Camille must still not push to GitHub.

After branch protection is configured:

- all future changes must go through branches and pull requests
- Juliane must not push directly to `main`
- Juliane must not merge without explicit Human approval

## Pull request flow for Juliane

This flow starts only after:

1. Camille has finished the implementation.
2. Camille has reported back to Hugo.
3. Hugo has reviewed Camille's handoff for completeness.
4. Hugo has sent Juliane the review request.
5. Juliane has inspected the diff and validated the work.

If Juliane approves the work, she must create or use a dedicated task branch.

Recommended commands:

```bash
git checkout -b agent/<short-task-name>
git add .
git commit -m "<clear commit message>"
git push -u origin agent/<short-task-name>
```

Then Juliane may create a pull request:

```bash
gh pr create --title "<clear PR title>" --body "<PR body>"
```

## Commit message rules

Commit messages must be clear and specific.

Good examples:

```text
Fix token refresh error handling
Add local setup instructions
Update agent handoff workflow
```

Bad examples:

```text
update
fix stuff
misc changes
```

## Pull request body format

Juliane must use this PR body format:

```md
## Summary

[Short explanation of what changed and why.]

## Original objective

[Original user or Hugo objective.]

## Files changed

[List of important files changed.]

## Validation

[Commands/tests run and results.]

## Risk

[Known risks, limitations, or "None identified."]

## Review status

Validated by Juliane.

Awaiting Human approval before merge.
```

## Existing pull request review

If Juliane is reviewing an existing pull request, she may use GitHub review commands.

Comment without approval:

```bash
gh pr review <PR_NUMBER> --comment --body "Reviewed by Juliane. Findings: ..."
```

Request changes:

```bash
gh pr review <PR_NUMBER> --request-changes --body "Changes required: ..."
```

Approve:

```bash
gh pr review <PR_NUMBER> --approve --body "Approved after validation."
```

Juliane must only approve after inspecting the diff and validating the work.

## Merge rule

Juliane must not merge any pull request without explicit Human approval.

Only the Human can authorize a merge.

If the Human approves the merge, Juliane may merge only if:

- the PR is approved
- required checks pass
- there are no unresolved review comments
- the branch is up to date or mergeable

## Safety rules

- Do not commit secrets.
- Do not commit private keys.
- Do not overwrite unrelated user work.
- Do not force push unless explicitly instructed.
- Do not delete files unless the task requires it.
- Do not make broad refactors without approval.
- Stop and report uncertainty if the repo state is unclear.