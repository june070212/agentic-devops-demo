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

## `main` branch protection (`protect-main` ruleset)

[`.github/rulesets/main.json`](.github/rulesets/main.json) mirrors the live ruleset. Keep both in sync:
after editing the file, apply it with
`gh api -X PUT repos/june070212/agentic-devops-demo/rulesets/<id> --input .github/rulesets/main.json`.

- Changes reach `main` only through a pull request; force pushes and branch deletion are blocked.
- Required status checks, accepted only from GitHub Actions (`integration_id` 15368):
  `test` (CI tests + lint), `analyze` (CodeQL) and `dependency-review`.
  `dependency-review` runs on every pull request, so requiring it does not block merges.
- CodeQL code scanning blocks merges on high-or-higher security alerts, and Copilot code review runs on every push.
- All workflow actions are pinned to full commit SHAs; Dependabot keeps the pins current.

> **Known risk — solo-maintainer repository.** The ruleset requires **0 approving reviews** and no
> code-owner review, so a pull request author (including an agent-authored PR merged by the maintainer)
> can merge without an independent human review. All PRs so far were merged by their author with
> 0 approvals. The required checks above are the only enforced gate. If a second maintainer joins,
> set `required_approving_review_count` to 1 and `require_code_owner_review` to `true`, and add an
> admin `pull_request` bypass only if emergency merges are still needed.
