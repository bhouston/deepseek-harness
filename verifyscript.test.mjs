import { findCounterexample } from '@verifyscript/core';
import { abbreviateHomePath, resolveWorkingDirectory } from './packages/util/workspace-path/src/index.ts';
import { acceptedDecision, isRecord, ScheduleId, scheduleTitle } from './packages/schedule/schedule/src/domain.ts';
import { buildGlobCommand, sampleAcrossTopLevel } from './packages/fs/tool-fs-search/src/glob.ts';
import { computeHunkDiffs, stoppedFromMeta } from './packages/fs/tool-fs/src/diff.ts';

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
// These glob properties have not been statically verified.
const globPatterns = ['*.ts', 'src/*.ts', '**/*', '.git/*', '-x', '', 'dir/sub/file'];
const globPaths = [undefined, '.', 'src', '-leading', '/absolute'];
const globFailure = findCounterexample(
  (integer) => ({ pattern: globPatterns[integer(0, globPatterns.length - 1)], path: globPaths[integer(0, globPaths.length - 1)] }),
  (input) => {
    const result = buildGlobCommand(input);
    return result.includes('--files') && result.includes(`--glob=${input.pattern}`)
      && (input.path === undefined || (result[result.length - 2] === '--' && result[result.length - 1] === input.path));
  },
  { numRuns: 5000 },
);
if (globFailure) { console.error(globFailure); process.exitCode = 1; }
else console.log('No glob-command counterexample in 5000 generated inputs.');

const pathSets = [[], ['a'], ['a/x', 'a/y', 'b/x'], ['x', 'y', 'z'], ['a/x', 'a/x', 'b/y'], ['/root/a', '/root/b']];
const sampleFailure = findCounterexample(
  (integer) => ({ paths: pathSets[integer(0, pathSets.length - 1)], maxItems: integer(0, 6) }),
  ({ paths, maxItems }) => {
    const result = sampleAcrossTopLevel(paths, maxItems);
    return result.items.length <= paths.length && result.items.length <= maxItems && result.shown <= result.total;
  },
  { numRuns: 5000 },
);
if (sampleFailure) { console.error(sampleFailure); process.exitCode = 1; }
else console.log('No glob-sampling counterexample in 5000 generated inputs.');
// These diff properties have not been statically verified.
const diffTexts = ['', 'a', 'a\n', 'a\nb', '\n', '🙂\n'];
const diffFailure = findCounterexample(
  (integer) => ({ path: ['', 'file', 'dir/a'][integer(0, 2)], text: diffTexts[integer(0, diffTexts.length - 1)] }),
  ({ path, text }) => computeHunkDiffs(path, text, text).length === 0,
  { numRuns: 5000 },
);
if (diffFailure) { console.error(diffFailure); process.exitCode = 1; }
else console.log('No equal-text diff counterexample in 5000 generated inputs.');

const metadata = [undefined, null, false, [], {}, { stopped: true }, { stopped: false }, { stopped: 1 }, { stopped: 'true' }];
const stoppedFailure = findCounterexample(
  (integer) => ({ meta: metadata[integer(0, metadata.length - 1)] }),
  ({ meta }) => {
    const result = stoppedFromMeta(meta);
    return result === (typeof meta === 'object' && meta !== null && !Array.isArray(meta) && meta.stopped === true);
  },
  { numRuns: 5000 },
);
if (stoppedFailure) { console.error(stoppedFailure); process.exitCode = 1; }
else console.log('No stopped-flag counterexample in 5000 generated inputs.');
// These schedule properties have not been statically verified.
const titles = ['task', '  task  ', 'x'.repeat(120), '𐐀', 't\n'];
const titleFailure = findCounterexample(
  (integer) => ({ title: titles[integer(0, titles.length - 1)] }),
  ({ title }) => {
    const result = scheduleTitle(title);
    return result === title.trim() && result.length > 0 && result.length <= 120;
  },
  { numRuns: 5000 },
);
if (titleFailure) { console.error(titleFailure); process.exitCode = 1; }
else console.log('No schedule-title counterexample in 5000 generated inputs.');

const identityFailure = findCounterexample(
  (integer) => ({ value: ['', 'id', '  ', '日'][integer(0, 3)], epoch: integer(-1000000, 1000000) }),
  ({ value, epoch }) => ScheduleId(value) === value && acceptedDecision('daily', epoch) === epoch,
  { numRuns: 5000 },
);
if (identityFailure) { console.error(identityFailure); process.exitCode = 1; }
else console.log('No schedule-identity counterexample in 5000 generated inputs.');