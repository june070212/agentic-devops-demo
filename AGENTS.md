# Agent instructions

- Plain Node.js (CommonJS), no dependencies. Tests: `npm test`. Lint: `npm run lint` (no tabs).
- Fix bugs in `src/`; tests in `test/` describe the correct behaviour — do not weaken them.
- Never edit `.github/` (CI and policy). Never commit secrets.
- Agents open **draft** pull requests only. A human reviews, approves, merges and approves production deploys.
