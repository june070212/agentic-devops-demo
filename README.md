# agentic-devops-demo

Demo repository for the **Agentic Workflow** app (Copilot SDK + Foundry Local).
`banking-utils` contains intentional bugs; CI fails until an agent fixes them.

GitHub DevOps flow covered: issues → Copilot instructions → pull request with CODEOWNERS →
security gates (CodeQL, dependency review, Dependabot, secret scanning + push protection) →
ruleset on `main` → GitHub Actions CI → `production` environment with a required reviewer.

```bash
npm test
npm run lint
```
