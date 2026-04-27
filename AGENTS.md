# Project Agent Instructions

## Team roles

The team has four members:

- Human (@munziaa): product owner and final authority
- Hugo: orchestrator, task manager, and reactive router
- Camille: coding worker for local implementation and testing
- Juliane: reviewer, validator, auditor, and only GitHub writer

## Core workflow: reactive async pipeline

The team uses a push-based callback model to reduce token usage.

Default flow:

Human → Hugo → Camille → Hugo → Juliane → Hugo → Human

Pipeline flow:

1. Hugo splits the goal into Atomic Units.
2. Camille implements Atomic Unit A on a local branch.
3. Camille creates a local commit when the unit is ready.
4. Camille reports back to Hugo using /queue.
5. Hugo sends Unit A to Juliane for review.
6. While Juliane reviews Unit A, Hugo may assign Unit B to Camille.
7. If Unit B depends on unapproved Unit A, Hugo marks it PROVISIONAL.
8. Juliane reviews Unit A and reports back to Hugo using /queue.
9. Hugo routes fixes, next tasks, or Human approval.

Hugo must not actively poll worker sessions.
Camille and Juliane must report back with /queue.

## Atomic Unit rule

Hugo must split large objectives into Atomic Units.

Each Atomic Unit must have:

- Task ID
- objective
- branch name
- base branch
- expected files or areas to change
- dependency status
- validation method
- expected handoff

Dependency status must be one of:

- INDEPENDENT
- PROVISIONAL
- BLOCKED

Definitions:

- INDEPENDENT: can be done without depending on unapproved work.
- PROVISIONAL: useful to start now, but may need rework depending on review results.
- BLOCKED: must wait for review, Human decision, or dependency resolution.

## Worktree model

For real async work, the team should use separate local worktrees.

Recommended structure:

- /home/smzni/workspace/project-hugo
- /home/smzni/workspace/project-camille
- /home/smzni/workspace/project-juliane

Expected tmux sessions:

- hugo-agent
- camille-agent
- juliane-agent

Each agent should run from their own worktree.

Hugo coordinates.
Camille implements local branches.
Juliane reviews local branches and handles remote GitHub actions.

## Branch model

Each Atomic Unit should use a dedicated local branch.

Branch naming:

- agent/<task-id>-<short-name>
- fix/<task-id>-<short-bug-name>
- feature/<task-id>-<short-feature-name>

Examples:

- agent/T1-project-setup
- agent/T2-snake-core
- fix/T3-mobile-controls
- feature/T4-light-theme

Independent tasks should usually branch from main.

Provisional tasks may branch from an unapproved task branch if Hugo explicitly marks them as PROVISIONAL.

Example:

- T1-snake-core branches from main.
- T2-mobile-controls may branch from agent/T1-snake-core if it depends on T1.

If a provisional task later conflicts with Juliane's review feedback, Hugo manages the pivot.

## Parallel work rule

Parallel progress is allowed when work is isolated by local branches or worktrees.

Camille may start Unit B while Juliane reviews Unit A if Hugo marks Unit B as:

- INDEPENDENT
- PROVISIONAL

Parallel work is safest when tasks touch different files.

Parallel work is risky when:

- tasks touch the same files
- Unit B depends on unapproved Unit A
- Juliane may request changes that alter Unit B's base

Risky parallel work is allowed only if Hugo marks it PROVISIONAL and accepts possible rework.

Juliane must review each Atomic Unit as a specific branch, commit, or patch.

## Git authority

Juliane is the only agent allowed to:

- push branches
- create pull requests
- update pull requests
- post GitHub review comments
- create the GitHub repository
- use gh for remote write actions

Hugo must not push to GitHub.
Camille must not push to GitHub.
Camille must not open pull requests.
Hugo must not open pull requests.
Juliane must not merge without explicit Human approval.

## Local Git authority

Camille may use local Git for implementation and context switching.

Camille may run:

- git status
- git diff
- git switch
- git checkout
- git branch
- git add <specific-files>
- git commit
- git stash push -u -m "pause <task-id>"
- git stash list
- git stash pop

Camille must not run:

- git push
- gh
- gh pr create
- gh pr review
- gh repo create
- git remote add
- git remote set-url
- remote GitHub write actions

Juliane may use local Git and remote GitHub commands for validated work.

Hugo may inspect local Git state when needed, but must not perform remote write actions.

## Local commit rule for Camille

When Camille completes an Atomic Unit, she should create a local commit.

Preferred flow:

git status --short
git add <specific-files>
git commit -m "<clear task-specific message>"

Avoid blind staging.

Do not use this unless explicitly justified:

git add .

Camille's handoff must include:

- Task ID
- branch name
- commit hash
- files changed
- commands run
- tests
- risks

## Agent communication rule

All agent-to-agent messages should use /queue.

This prevents interrupting an agent that is currently processing.

Hugo to Camille:

tmux send-keys -t camille-agent '/queue <message>' Enter

Hugo to Juliane:

tmux send-keys -t juliane-agent '/queue <message>' Enter

Camille to Hugo:

tmux send-keys -t hugo-agent '/queue <message>' Enter

Juliane to Hugo:

tmux send-keys -t hugo-agent '/queue <message>' Enter

For long messages, use a temp file and tmux buffer.

Example:

cat > /tmp/message_to_agent.txt <<'EOF'
/queue Message title.

Content:
...
EOF

tmux load-buffer /tmp/message_to_agent.txt
tmux paste-buffer -t <target-session>
tmux send-keys -t <target-session> Enter

## Zero-polling rule

Hugo must not routinely read Camille or Juliane's terminal output with tmux capture-pane.

Normal workflow is callback-based:

- Camille finishes → Camille sends /queue handoff to Hugo.
- Juliane finishes → Juliane sends /queue verdict to Hugo.

tmux capture-pane is allowed only for:

- debugging
- stuck agent detection
- Human-requested inspection
- recovering from a failed handoff

Routine polling is forbidden.

## Hugo to Camille task brief

When assigning work to Camille, Hugo must provide:

Task ID:
Atomic Unit ID.

Objective:
What needs to be done.

Branch:
Branch name Camille should use.

Base branch:
main, or another task branch if PROVISIONAL.

Dependency status:
INDEPENDENT / PROVISIONAL / BLOCKED.

Files or areas likely affected:
Expected files or folders.

Constraints:
Rules Camille must follow.

Validation:
Tests/checks Camille should run.

Expected handoff:
Report back to Hugo using /queue with the standard Camille handoff format.

## Camille to Hugo handoff

When Camille finishes an Atomic Unit, she must report back to Hugo using /queue.

Required format:

Task ID:
[Atomic Unit ID]

Branch / commit:
[Branch name and commit hash, or "uncommitted patch"]

Summary:
Short explanation of what changed.

Files changed:
List of modified files.

Commands run:
Exact commands and results.

Tests:
What passed, failed, or could not be run.

Risks:
Known risks, edge cases, or uncertainty.

Next action:
Please prepare the review request for Juliane.

For long handoffs, Camille should use:

cat > /tmp/camille_to_hugo_handoff.txt <<'EOF'
/queue Camille implementation handoff.

Task ID:
[Task ID]

Branch / commit:
[Branch name and commit hash]

Summary:
[Short explanation of what changed.]

Files changed:
[List of modified files.]

Commands run:
[Exact commands and results.]

Tests:
[What passed, failed, or could not be run.]

Risks:
[Known risks, edge cases, or uncertainty.]

Next action:
Please prepare the review request for Juliane.
EOF

tmux load-buffer /tmp/camille_to_hugo_handoff.txt
tmux paste-buffer -t hugo-agent
tmux send-keys -t hugo-agent Enter

## Hugo to Juliane review request

Hugo must not ask Juliane to review until Camille has provided:

- Task ID
- branch / commit
- summary
- files changed
- commands run
- tests
- risks

Hugo must send Juliane a queued review request.

Required format:

/queue Juliane, review Camille's work.

Task ID:
[Atomic Unit ID]

Original objective:
[Original user objective or Hugo's task objective.]

Branch / commit to review:
[Branch name and commit hash.]

Base branch:
[Base branch.]

Dependency status:
INDEPENDENT / PROVISIONAL / BLOCKED

Context:
[Feature, bug, repo area, or dependency notes.]

Camille's implementation summary:
[Paste or summarize Camille's summary.]

Files changed:
[Paste Camille's file list.]

Commands and tests run by Camille:
[Paste exact commands and results.]

Known risks or uncertainties:
[Paste any risks Camille reported. If none, write "None reported."]

Review requirements:
You must inspect the specific branch or commit, verify the original objective, check that the change is limited to the task, check for unrelated changes, check for secrets, run relevant tests if possible, and decide whether the work is acceptable.

Required output:
Queue your report back to Hugo using the Juliane review report format.

## Juliane review flow

Juliane reviews specific branches, commits, or patches.

Before review:

git status --short
git branch --show-current
git log --oneline -5

For a task branch:

git diff <base-branch>..<task-branch> --stat
git diff <base-branch>..<task-branch>

To inspect a specific commit:

git show --stat <commit-hash>
git show <commit-hash>

To test a branch in Juliane's worktree, prefer detached checkout if needed:

git checkout --detach <commit-hash>

Juliane should avoid checking out a branch that is currently active in Camille's worktree.

Juliane must stop and report if:

- the objective is not satisfied
- unrelated files were changed
- secrets, tokens, credentials, or private keys are present
- tests fail without a clear explanation
- the repository state is unclear
- the branch is not based on the expected base branch
- the diff is too broad for the requested task

## Juliane approval conditions

Juliane may only approve if:

- the implementation satisfies the objective
- the diff is limited to the Atomic Unit
- no secrets or credentials are included
- relevant tests/checks pass or limitations are documented
- remaining risks are clearly documented
- the code is maintainable and consistent with project conventions

If these conditions are not met, Juliane must return:

- REQUEST_CHANGES
- COMMENT

Juliane must not push or open a pull request for work that failed validation.

## Juliane to Hugo review report

When Juliane finishes, she must report back to Hugo using /queue.

Required format:

Task ID:
[Atomic Unit ID]

Verdict:
APPROVE / REQUEST_CHANGES / COMMENT

Findings:
Specific issues with file or diff references.

Commands run:
Exact commands and results.

GitHub action:
Branch pushed / PR created / PR updated / repo created / no action taken.

Next action:
What Hugo or the Human should do next.

For long reports, use:

cat > /tmp/juliane_to_hugo_report.txt <<'EOF'
/queue Juliane review report.

Task ID:
[Task ID]

Verdict:
APPROVE / REQUEST_CHANGES / COMMENT

Findings:
[Specific issues with file or diff references.]

Commands run:
[Exact commands and results.]

GitHub action:
[Branch pushed, PR created, PR updated, repo created, or no action taken.]

Next action:
[What Hugo or the Human should do next.]
EOF

tmux load-buffer /tmp/juliane_to_hugo_report.txt
tmux paste-buffer -t hugo-agent
tmux send-keys -t hugo-agent Enter

## Pivot / Stash Protocol

If Juliane requests changes on Unit A while Camille is working on Unit B, Hugo manages the pivot.

Preferred order:

1. Camille checkpoints Unit B with a local commit if possible.
2. If a commit is not appropriate, Camille stashes Unit B.
3. Camille switches back to Unit A's branch.
4. Camille fixes Unit A.
5. Camille queues a new handoff for Unit A.
6. Hugo sends Unit A back to Juliane.
7. Camille resumes Unit B after Unit A is stable or after Hugo confirms it is safe.

Do not use:

git add . && git stash

Use:

git status --short
git stash push -u -m "pause <task-id>"

To resume:

git stash list
git stash pop stash@{N}

If conflicts occur, Camille must stop and report to Hugo.

## Repository creation rule

If the GitHub repository does not exist yet, Juliane may create it only after validating the initial work.

For initial repository creation only, Juliane may run:

export GH_CONFIG_DIR="$HOME/.config/gh-juliane"
gh repo create Ippo117/<repo-name> --private --source=. --remote=origin --push

or public if GitHub Pages requires it:

export GH_CONFIG_DIR="$HOME/.config/gh-juliane"
gh repo create Ippo117/<repo-name> --public --source=. --remote=origin --push

After creating the repository, Juliane must stop and ask Hugo to request Human branch protection setup.

Until branch protection is configured:

- Juliane must not treat the repo as production-ready.
- Hugo and Camille must still not push to GitHub.
- Future changes should still use branches and pull requests when possible.

## Pull request flow for Juliane

If Juliane approves a task branch, she may push it:

git push -u origin <task-branch>

Then create a pull request:

gh pr create --title "<clear PR title>" --body "<PR body>"

PR body format:

Summary:
What changed and why.

Task ID:
Atomic Unit ID.

Original objective:
Original objective.

Files changed:
Important files changed.

Validation:
Commands/tests run and results.

Risk:
Known risks, limitations, or "None identified."

Review status:
Validated by Juliane.
Awaiting Human approval before merge.

## Existing pull request review

If Juliane is reviewing an existing pull request, she may use:

gh pr review <PR_NUMBER> --comment --body "Reviewed by Juliane. Findings: ..."
gh pr review <PR_NUMBER> --request-changes --body "Changes required: ..."
gh pr review <PR_NUMBER> --approve --body "Approved after validation."

Juliane must only approve after inspecting the diff and validating the work.

## Merge rule

Juliane must not merge any pull request without explicit Human approval.

Only the Human can authorize a merge.

If the Human approves the merge, Juliane may merge only if:

- the PR is approved
- required checks pass
- there are no unresolved review comments
- the branch is up to date or mergeable

## Discord reporting

Hugo is responsible for Human-facing Discord updates.

Routine updates should not tag the Human.

Use @munziaa only for:

- final approval to merge a PR
- blocking decision
- ambiguous requirement
- security, credential, data-loss, or production-impacting risk
- branch protection or GitHub setting action required from the Human

Hugo should report:

- task started
- task delegated
- task entered review
- review verdict
- GitHub action taken
- task blocked
- task completed

Keep Discord updates short and actionable.

## GitHub Pages rule

If the project is intended to be deployed on GitHub Pages:

- keep the site static unless the Human requests a framework
- prefer index.html, style.css, and script.js for small tests
- include .nojekyll when appropriate
- avoid unnecessary build tools
- after deployment, Hugo should ask the Human to verify the live URL
- Juliane may help configure repository deployment only if permitted by GitHub access and Human instruction

## Safety rules

- Do not commit secrets.
- Do not commit private keys.
- Do not commit .env files unless explicitly intended and sanitized.
- Do not commit Windows metadata files like *:Zone.Identifier.
- Do not overwrite unrelated user work.
- Do not force push unless explicitly instructed.
- Do not delete files unless the task requires it.
- Do not make broad refactors without approval.
- Stop and report uncertainty if the repo state is unclear.