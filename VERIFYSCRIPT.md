# VerifyScript study

This branch adds [VerifyScript](https://verifyscript.org) contracts to the packages that parse and compute the most: `packages/schedule`, `packages/util` and `packages/fs`. The rest of the project is not studied.

```bash
pnpm install --frozen-lockfile --ignore-scripts
pnpm verify
```

The batch review verified 88 of the 97 tracked contract proofs. The remaining 9 proofs are still unresolved. The check needs no build.

- `verifyscript.tsconfig.json` selects the checked folders and reads workspace packages from their sources.
- `verifyscript.d.ts` describes the workspace packages outside those folders.
- Contracts are JSDoc tags on the functions. Some functions are stated in another form with the same behavior, so that VerifyScript can check them.

Functions that VerifyScript cannot check are run with generated inputs. This tests them; it proves nothing about them:

```bash
node --import tsx verifyscript.test.mjs
```
