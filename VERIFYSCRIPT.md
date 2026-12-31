# VerifyScript study

This branch adds [VerifyScript](https://verifyscript.org) 0.0.24 contracts to the packages that parse and compute the most: `packages/schedule`, `packages/util` and `packages/fs`. The rest of the project is not studied.

```bash
pnpm install --frozen-lockfile
pnpm verify
```

The check needs no build and reports 97 verified functions and no diagnostics. It takes about two minutes.

- `verifyscript.tsconfig.json` selects the checked folders and reads workspace packages from their sources.
- `verifyscript.d.ts` describes the workspace packages outside those folders.
- Contracts are JSDoc tags on the functions. Some functions are stated in another form with the same behavior, so that VerifyScript can check them.

Functions that VerifyScript cannot check are run with generated inputs. This tests them; it proves nothing about them:

```bash
node --import tsx verifyscript.test.mjs
```
