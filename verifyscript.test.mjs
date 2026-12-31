import { findCounterexample } from '@verifyscript/core';
import { resolveWorkingDirectory } from './packages/util/workspace-path/src/index.ts';

const choices = [undefined, null, '', 'home', 0, false, {}, ['path']];
const failure = findCounterexample(
  (integer) => ({ projected: choices[integer(0, choices.length - 1)], fallback: [undefined, '', 'fallback'][integer(0, 2)] }),
  ({ projected, fallback }) => {
    const result = resolveWorkingDirectory(projected, fallback);
    return (typeof projected !== 'string' || result === projected)
      && (typeof projected === 'string' || result === fallback);
  },
  { numRuns: 5000 },
);
if (failure) { console.error(failure); process.exitCode = 1; }
else console.log('No counterexample in 5000 generated inputs.');
