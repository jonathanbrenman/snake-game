Adds a GitHub Actions workflow to build and deploy the `dist/` folder to GitHub Pages, and updates README with deployment instructions.

Files changed:

- .github/workflows/gh-pages.yml (new)
- gulpfile.js (assets task)
- README.md (deployment docs)
- tests/ and jest config to support CI testing

Notes:

- The workflow triggers on pushes to `main`. Merge this branch or change the workflow triggers if you prefer a different flow.
- To create the PR using GitHub CLI run: `gh auth login` (interactive) then:

  gh pr create --base main --head feature/lint-readme --title "chore(ci): add GitHub Pages workflow and docs" --body-file .github/PR_BODY.md

Or create it from the web UI and paste the contents of this file into the PR description.
