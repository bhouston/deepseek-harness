import { findCounterexample } from '@verifyscript/core';
import { abbreviateHomePath, resolveWorkingDirectory } from './packages/util/workspace-path/src/index.ts';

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

const abbreviationFailure = findCounterexample(
  (integer) => ({ path: ['', '/home/me', '/home/me/a', 'C:\\Users\\me', '~', 'other'][integer(0, 5)], home: [undefined, '', '/', '/home/me', 'C:\\Users\\me'][integer(0, 4)] }),
  ({ path, home }) => {
    const result = abbreviateHomePath(path, home);
    return ((home !== undefined && home !== '') || result === path)
      && (result === path || result.startsWith('~'))
      && (path !== '' || result === '');
  },
  { numRuns: 5000 },
);
if (abbreviationFailure) { console.error(abbreviationFailure); process.exitCode = 1; }
else console.log('No abbreviation counterexample in 5000 generated inputs.');