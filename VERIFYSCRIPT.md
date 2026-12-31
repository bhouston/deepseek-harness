# VerifyScript study

Run `pnpm verify` to check the current contracts with VerifyScript 0.0.24. The check reports three verified functions: `resolveWorkingDirectory`, the limited guarantees on `abbreviateHomePath`, and its helper `isWindowsStylePath`, which has no explicit functional guarantee. Run `node verifyscript.test.mjs` to check the same guarantees with generated inputs. This is an incomplete study; the remainder of the project has not been checked.
