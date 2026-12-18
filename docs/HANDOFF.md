# Warlog handoff

## Start with the target revision

Record the branch and commit under review. Compare the working tree with the current remote before continuing another session's work. Inspect actual changes before deciding whether to reuse a patch.

## Evidence and next steps

- Read [Alpha status](V41-ALPHA.md) for engine selection, assumptions and outstanding checks. Track the 17 priority configurations individually. Separate catalog entries, implemented behavior, observed execution and independently validated outcomes.
- Consult [calibration](V4-CALIBRATION-PLAN.md) and [findings](FINDINGS.md) for evidence gates. For a new skill, check eligibility, timing, cooldown, target selection and effect expiration where applicable. Record gaps explicitly.
- Review [the fit workflow](../.github/workflows/fit.yml) and [fit implementation](../scripts/fit.mjs) before evaluating activation behavior. An Alpha change alone is not evidence of a new fit.
- Follow the [README](../README.md) for tests. Record the revision, inputs, commands, results, unresolved failures and next independent test with each handoff.

## Historical checkpoint

The earlier handoff at `d8c919e` recorded 389 of 390 passing tests and a timeout in `tests/data-route.test.js`. This is a historical observation only. Establish a fresh baseline before attributing failures. Preserve the original research archive separately, including experiment provenance and privacy restrictions.
