import { findCounterexample } from '@verifyscript/core';
import { abbreviateHomePath, resolveWorkingDirectory } from './packages/util/workspace-path/src/index.ts';
import { isRecord } from './packages/schedule/schedule/src/domain.ts';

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
const recordValues = [undefined, null, false, 0, NaN, '', 'x', [], [1], {}, { key: 1 }];
const recordFailure = findCounterexample(
  (integer) => ({ value: recordValues[integer(0, recordValues.length - 1)] }),
  ({ value }) => {
    const result = isRecord(value);
    return (!result || value !== null)
      && (!result || typeof value === 'object')
      && (!result || !Array.isArray(value))
      && (result || typeof value !== 'object' || value === null || Array.isArray(value));
  },
  { numRuns: 5000 },
);
if (recordFailure) { console.error(recordFailure); process.exitCode = 1; }
else console.log('No record counterexample in 5000 generated inputs.');