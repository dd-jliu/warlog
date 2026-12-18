# Warlog development

## Scope and collaboration

- Check the target branch, current remote revision and local changes before editing. If offline, identify the snapshot used and flag the uncertainty.
- Preserve concurrent work and unrelated changes. Never force-push shared branches. Verify whether historical patches already exist before applying them.
- Write repository documentation in English. Keep exploratory scripts outside the repository unless accepted as project tooling.
- Keep credentials, private reports and identifiable player names out of commits, documentation and logs. Use anonymized fixtures.

## Simulator and delivery

- Keep V4 as the default until an approved promotion. Isolate experimental behavior in V4.1 Alpha. Keep engine selection separate from model fitting and activation.
- Distinguish observed mechanics, hypotheses and validated behavior. Protect independent holdouts and exclude replay-derived knowledge from pre-battle inputs.
- Establish a relevant baseline and run targeted checks plus regression tests proportionate to the change. Report evidence, remaining gaps and any checks that could not run.
- Continue authorized work independently and report meaningful milestones. Preserve rollback paths. Do not force model activation without explicit approval.

See [the handoff](docs/HANDOFF.md) for the current evidence sources.
