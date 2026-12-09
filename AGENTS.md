# Project workflow

These are the user's standing instructions for work in this repository.

- Start from a GitHub user story and its acceptance criteria. For now, select only DHL stories and assign each selected issue to `Immanuel-Cairo` before implementation. Check for existing work and dependencies first.
- Read the current [GitHub branching model](https://github.com/Immanuel-Cairo/gifts4u-control-tower/wiki/Branchingmodel). Create a separate branch from the latest `origin/develop`: `feature/Rxx-US-yy-description` for a story, preserving the exact story ID. Ordinary fixes use `bugs/description`; release hotfixes use `hotfix/description` from `release`.
- Follow `ISSUES_CREATION.md`: one independently reviewable issue, one branch, one PR. Preserve unrelated local changes.
- Read the relevant designs in `products/fds/`, the requirements, and the prototype before implementing. Keep API contracts, service responsibilities, terminology and UI behavior aligned. Document concrete implementation choices and remaining gaps honestly.
- Put all frontend implementation in the existing Svelte app at `code/frontend/svelte`; do not add a separate PoC frontend.
- Match the surrounding application's architecture, naming, formatting, components and dependencies. Reuse existing patterns.
- Style DHL pages after the official DHL sites (yellow/red); scope that styling to DHL routes. Consult the frontend prototype for information hierarchy and keep the supply chain visible as connected stages and transport legs, not unrelated cards. Do not invent shipment progress.
- Add or update meaningful backend tests for functionality and bug fixes, including acceptance criteria and relevant error paths. Do not add frontend tests or Playwright for these stories; preserve unrelated existing tests. Run affected backend tests and the frontend lint, type checks and build used by `.github/workflows/`; extend CI when a changed component is not yet covered.
- Push the workbranch and always open a pull request to `develop` with the story ID, `Closes #<issue>`, design references, behavior and actual test results. Check the GitHub Actions results and fix failures caused by the change before reporting completion. Report any external blocker or unverified check explicitly.
- Leave the PR ready for another team member's review. Do not merge or promote to `release`/`master` without a separate instruction and the required approval/checks.
- Request reviews from the repository teammates (currently `verm0205`, `Ashraf-Abdallah1`, `TJKemperman`, `NootWootHZ`). Exclude `michielveen` (Michiel Veen) and the PR author; verify the current collaborator list before requesting reviews.
- Finish with the issue, branch, PR link and validation outcome. Communicate with the user in Dutch.
