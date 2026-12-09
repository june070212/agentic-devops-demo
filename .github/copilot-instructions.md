# Copilot instructions

These rules apply to Copilot chat, the Copilot cloud agent and Copilot code review.

## Security (blocking)
- Never hard-code secrets, tokens or passwords; read them from environment variables.
- Treat every request value (query, body, headers, URL) as untrusted: validate type and range.
- Encode user data before writing it into HTML; never build HTML, SQL, shell commands or file
  paths by string concatenation with user input.
- Do not add dependencies. If one is unavoidable, pin an exact version without known high or
  critical advisories (dependency review fails the PR otherwise).
- Fix the root cause of CodeQL or dependency findings — never suppress, ignore or weaken a check.
- Errors returned to clients must not include stack traces or internal details.

## Workflow
- Plain Node.js (CommonJS). Tests: `npm test`. Lint: `npm run lint` (`scripts/lint.js`).
- Do not weaken tests in `test/`; they describe the correct behaviour.
- Never edit `.github/` (CI and policy).
- Agents open **draft** pull requests only. A human reviews, approves, merges and approves
  production deploys.
