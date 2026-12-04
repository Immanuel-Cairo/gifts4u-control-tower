# Project workflow

These are the user's standing instructions for work in this repository.

- Start from a GitHub user story and its acceptance criteria. For now, select only DHL stories and assign each selected issue to `Immanuel-Cairo` before implementation. Check for existing work and dependencies first.
- Read the current [GitHub branching model](https://github.com/Immanuel-Cairo/gifts4u-control-tower/wiki/Branchingmodel). Create a separate branch from the latest `origin/develop`: `feature/Rxx-US-yy-description` for a story, preserving the exact story ID. Ordinary fixes use `bugs/description`; release hotfixes use `hotfix/description` from `release`.
- Follow `ISSUES_CREATION.md`: one independently reviewable issue, one branch, one PR. Preserve unrelated local changes.
- Read the relevant designs in `products/fds/`, the requirements, and the prototype before implementing. Keep API contracts, service responsibilities, terminology and UI behavior aligned. Document concrete implementation choices and remaining gaps honestly.
- Match the surrounding application's architecture, naming, formatting, components and dependencies. Reuse existing patterns.
- Always add or update meaningful automated tests for functionality and bug fixes, including acceptance criteria and relevant error paths. Run the affected tests, lint, type checks and builds used by `.github/workflows/`; extend CI when a changed component is not yet covered.
- Push the workbranch and always open a pull request to `develop` with the story ID, `Closes #<issue>`, design references, behavior and actual test results. Check the GitHub Actions results and fix failures caused by the change before reporting completion. Report any external blocker or unverified check explicitly.
- Leave the PR ready for another team member's review. Do not merge or promote to `release`/`master` without a separate instruction and the required approval/checks.
- Finish with the issue, branch, PR link and validation outcome. Communicate with the user in Dutch.
