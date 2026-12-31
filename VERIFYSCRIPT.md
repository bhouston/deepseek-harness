# VerifyScript study

Run `pnpm verify` to check the current contracts with VerifyScript 0.0.24. The check reports four verified functions: `resolveWorkingDirectory`, `isRecord`, the limited guarantees on `abbreviateHomePath`, and its helper `isWindowsStylePath`, which has no explicit functional guarantee. Run `node --import tsx verifyscript.test.mjs` to check those guarantees and selected, not statically verified glob command, sampling, diff, and schedule properties with generated inputs. This is an incomplete study; the remainder of the project has not been checked.

The configuration supports a fresh install and a complete project build. If only one of the brand or time packages has been built, build both before running the check; VerifyScript otherwise reports ambiguous imports.
