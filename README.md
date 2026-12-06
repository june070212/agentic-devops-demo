# agentic-devops-demo

Demo repository for the **Agentic Workflow** app (Copilot SDK + Foundry Local).
`banking-utils` contains intentional bugs; CI fails until an agent fixes them.

GitHub DevOps flow covered: issues → Copilot instructions → pull request with CODEOWNERS →
security gates (CodeQL, dependency review, Dependabot, secret scanning + push protection) →
ruleset on `main` → GitHub Actions CI → `production` environment with a required reviewer.

Demo note: [Issue #20](https://github.com/june070212/agentic-devops-demo/issues/20)
tracks a documentation-only change through the seven stages above. Observe the existing
checks on its draft pull request; human review, merge, and release remain with the user.

```bash
npm test
npm run lint
```
