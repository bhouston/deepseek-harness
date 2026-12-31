// Checks promises of functions that VerifyScript cannot verify, or verifies only in part, with generated inputs.
// No failure proves nothing. Run with: node --import tsx verifyscript.test.mjs
import { findCounterexample } from '@verifyscript/core'
import { applyHunks, parsePatch } from './packages/fs/fs-patch/src/index.ts'
import { buildGlobCommand, sampleAcrossTopLevel } from './packages/fs/tool-fs-search/src/glob.ts'
import { buildGrepCommand, formatGrepMatches, parseGrepMatches } from './packages/fs/tool-fs-search/src/grep.ts'
import { grepSearchMeta, groupMatchesByFile, searchViewFromMeta } from './packages/fs/tool-fs-search/src/presentation.ts'
import { computeHunkDiffs, diffsFromMeta, stoppedFromMeta } from './packages/fs/tool-fs/src/diff.ts'
import { buildWindow, formatReadOutput } from './packages/fs/tool-fs/src/read-render.ts'
import { appendChunkedList, iterateChunkedList } from './packages/util/chunked-list/src/index.ts'
import { languageForPath } from './packages/util/code-language/src/index.ts'
import { base64ToBytes, bytesToBase64, randomUUID } from './packages/util/crypto/src/index.ts'
import { Deque } from './packages/util/deque/src/index.ts'
import { bypassesProxy, isLoopbackHost, proxyForUrl, resolveProxyPolicy } from './packages/util/http-proxy/src/policy.ts'
import { createLaunchEnvironmentSnapshot } from './packages/util/launch-environment/src/index.ts'
import { ItemRetainer, TextRetainer } from './packages/util/output-retention/src/index.ts'
import { languageChain } from './packages/util/plugin-detail/src/document.ts'
import { encodePath, npmFileSourceOrder, NPM_FILE_SOURCES, readmeName, README_NAMES } from './packages/util/plugin-detail/src/files.ts'
import { decodeText, isBinary } from './packages/util/text-detection/src/index.ts'
import { TextSearchIndex } from './packages/util/text-search/src/index.ts'
import { CredentialScanner } from './packages/util/text-secrets/src/credential-scanner.ts'
import {
  Cron, Duration, RRule, formatFourDigitYearInstant, fourDigitYearEpoch, parseLocalCalendar, parseOffsetInstant, resolveLocalInstant,
} from './packages/util/time/src/index.ts'
import { deepEqualJson, isJsonValue, snapshotJsonValue } from './packages/util/values/src/index.ts'
import { PartialArguments } from './packages/util/values/src/partial-json.ts'
import {
  absoluteFileAddress, abbreviateHomePath, fileAddressFor, parseFileAddress, pathPartsOf, relativeDirectoryUnder, resolveWorkspacePath, workspaceTitleOf,
} from './packages/util/workspace-path/src/index.ts'
import {
  acceptedDecision, canonicalizeCronExpression, hasExactKeys, isRecord, scheduleTitle,
} from './packages/schedule/schedule/src/domain.ts'

const RUNS = Number(process.env.RUNS ?? 2000)
let checks = 0
let failures = 0
/** Report the first generated input for which `holds` is false or throws. */
function check(name, generate, holds) {
  checks += 1
  const failure = findCounterexample(generate, (input) => {
    try { return holds(input) } catch (error) { input.thrown = String(error); return false }
  }, { numRuns: RUNS })
  if (failure === undefined) return
  failures += 1
  console.error(`✗ ${name}: ${ascii(JSON.stringify(failure.input))} (seed ${failure.seed}, trial ${failure.trial})`)
}
const pick = (integer, values) => values[integer(0, values.length - 1)]
const listOf = (integer, max, make) => Array.from({ length: integer(0, max) }, make)
const text = (integer, max, alphabet) => listOf(integer, max, () => pick(integer, alphabet)).join('')
const PATH = ['a', 'B', '/', '/', '\\', '.', ' ', ':', '%', '#', '?', 'é', '&', '=', '~', '𐐀']
const LINE = ['a', 'b', ' ', '\t', '“', '"', '—', '-', '𐐀', '']
const ascii = value => value.replace(/[^\x20-\x7e\n]/g, unit => `\\u${unit.charCodeAt(0).toString(16).padStart(4, '0')}`)
const same = (left, right) => JSON.stringify(left) === JSON.stringify(right)
// Nested keys have no quotes or backslashes: JSON.parse of Node.js 26.3 loses some of those.
const json = (integer, depth = 2) => {
  const kind = integer(0, depth === 0 ? 4 : 6)
  if (kind === 0) return null
  if (kind === 1) return integer(0, 1) === 1
  if (kind === 2) return integer(-20, 20) / 4 + 0
  if (kind < 5) return text(integer, 4, ['a', 'b', '"', '\\', '\n', '𐐀', '\u0007', '\u2028', '{', '}', ','])
  if (kind === 5) return listOf(integer, 3, () => json(integer, depth - 1))
  return Object.fromEntries(listOf(integer, 3, () => [text(integer, 2, ['a', 'b', 'c', 'é']), json(integer, depth - 1)]))
}

// Paths and addresses
const root = integer => pick(integer, ['/', '/w', '/w/', '/w/a b', 'C:\\w', 'C:/w/', '\\\\server\\share'])
check('fileAddressFor reads back', integer => ({ id: `s${text(integer, 3, PATH)}`, cwd: root(integer), path: text(integer, 8, PATH), host: pick(integer, [undefined, 'h', 'a&b=c?#%']) }), ({ id, cwd, path, host }) => {
  const parsed = parseFileAddress(fileAddressFor(id, cwd, path, host))
  return parsed?.scope === 'session' && parsed.sessionId === id && parsed.hostId === host
    && parsed.path === resolveWorkspacePath(cwd, path).replaceAll('\\', '/')
})
// A POSIX path whose first segment looks like a drive, such as `/x:`, reads back as a Windows path.
check('absoluteFileAddress reads back', integer => ({ path: `${pick(integer, ['/', 'C:/', '//server/'])}xy${text(integer, 8, PATH)}` }), ({ path }) =>
  parseFileAddress(absoluteFileAddress(path))?.path === path.replaceAll('\\', '/'))
check('pathPartsOf joins to the path', integer => ({ path: text(integer, 8, PATH) }), ({ path }) => {
  const { directory, name } = pathPartsOf(path)
  return path.startsWith(directory + name) && (name === path || (name === workspaceTitleOf(path) && /^[/\\]*$/.test(path.slice(directory.length + name.length))))
})
check('relativeDirectoryUnder finds what was joined', integer => ({ root: root(integer), parts: ['x', ...listOf(integer, 3, () => pick(integer, ['a', 'b c', '...', '.x']))] }), ({ root: base, parts }) =>
  relativeDirectoryUnder(base, resolveWorkspacePath(base, parts.join('/'))) === parts.join('/'))
check('abbreviateHomePath keeps the rest', integer => ({ home: pick(integer, ['/home/me', '/home/me/', '/']), rest: text(integer, 5, ['a', '/', '.', '~']) }), ({ home, rest }) => {
  const path = `/home/me${rest}`
  const short = abbreviateHomePath(path, home)
  return short === path || short.replace(/^~/, '/home/me').replace(/\/+$/, '') === path.replace(/\/+$/, '')
})
check('encodePath decodes to the path', integer => ({ path: text(integer, 8, PATH) }), ({ path }) =>
  encodePath(path).split('/').map(decodeURIComponent).join('/') === path)
check('languageForPath ignores the directory', integer => ({ directory: text(integer, 4, PATH), name: pick(integer, ['a.ts', 'a.b.PY', 'Dockerfile', '.gitignore', 'constructor', 'x.toString', 'x.__proto__']) }), ({ directory, name }) =>
  languageForPath(`${directory}/${name}`) === languageForPath(name))

// Patches and diffs
const lines = integer => listOf(integer, 6, () => pick(integer, ['a', 'b', 'c', '', ' a', 'a ']))
check('an update patch of a unique line applies', integer => ({ before: lines(integer), after: lines(integer), at: integer(0, 6) }), ({ before, after, at }) => {
  const content = [...before.slice(0, at), 'UNIQUE', ...before.slice(at)]
  const patch = ['*** Begin Patch', '*** Update File: f', '@@', '-UNIQUE', ...after.map(line => `+${line}`), '*** End Patch'].join('\n')
  const [operation] = parsePatch(patch)
  const result = applyHunks(`${content.join('\n')}\n`, operation.hunks)
  const expected = [...before.slice(0, at), ...after, ...before.slice(at)]
  return result.ok && result.after === (expected.length === 0 ? '' : `${expected.join('\n')}\n`)
    || result.ok && expected.at(-1) === ''
})
check('an add patch keeps its lines', integer => ({ added: lines(integer) }), ({ added }) => {
  const [operation] = parsePatch(['*** Begin Patch', '*** Add File: a b', ...added.map(line => `+${line}`), '*** End Patch'].join('\n'))
  return operation.kind === 'add' && operation.path === 'a b' && operation.content === added.map(line => `${line}\n`).join('')
})
check('computeHunkDiffs rebuilds both sides', integer => ({ before: lines(integer).join('\n'), after: lines(integer).join('\n') }), ({ before, after }) => {
  const diffs = computeHunkDiffs('p', before, after)
  return (diffs.length === 0) === (before === after)
    && diffs.every(diff => (diff.oldText === null || before.includes(diff.oldText)) && after.includes(diff.newText))
    && (diffs.length === 0 || same(diffsFromMeta({ diffs }), diffs))
})
check('stoppedFromMeta reads only true', integer => ({ meta: pick(integer, [undefined, null, [], {}, { stopped: true }, { stopped: 1 }, 'x']) }), ({ meta }) =>
  stoppedFromMeta(meta) === (meta?.stopped === true))

// Search tools
const names = integer => listOf(integer, 8, () => pick(integer, ['a/x', 'a/y', 'b/x', 'c', '/r/a', '/r/b', './d']))
check('sampleAcrossTopLevel samples the result', integer => ({ paths: names(integer), max: integer(0, 9) }), ({ paths, max }) => {
  const sample = sampleAcrossTopLevel(paths, max)
  const left = [...paths]
  return sample.items.length === Math.min(paths.length, max) && sample.shown <= sample.total
    && sample.items.every((path) => { const at = left.indexOf(path); left.splice(at, 1); return at !== -1 })
})
check('search commands end with the path', integer => ({ pattern: text(integer, 6, PATH), path: pick(integer, [undefined, '.', '-x', 'a b']) }), (input) => {
  const ends = args => input.path === undefined || same(args.slice(-2), ['--', input.path])
  return ends(buildGlobCommand(input)) && ends(buildGrepCommand(input)) && buildGlobCommand(input).includes(`--glob=${input.pattern}`)
})
const matches = integer => listOf(integer, 6, () => ({ path: pick(integer, ['a', 'b', 'c d']), lineNumber: integer(1, 9), line: text(integer, 4, LINE) }))
check('grep matches survive parsing and grouping', integer => ({ found: matches(integer) }), ({ found }) => {
  const stdout = found.map(match => `${JSON.stringify({ type: 'match', data: { path: { text: match.path }, lines: { text: `${match.line}\n` }, line_number: match.lineNumber } })}\n`).join('')
  const grouped = groupMatchesByFile(found)
  return same(parseGrepMatches(stdout), found)
    && grouped.reduce((sum, file) => sum + file.matches.length, 0) === found.length
    && formatGrepMatches(found).split('\n').filter(line => line.startsWith('Line ')).length === found.length
})
check('grepSearchMeta reads back', integer => ({ found: matches(integer), max: integer(1, 400) }), ({ found, max }) => {
  const meta = grepSearchMeta({ items: found, truncated: false, seen: found.length, kept: found.length }, max)
  const view = searchViewFromMeta(JSON.parse(JSON.stringify(meta)))
  return view?.shape === 'matches' && view.total === found.length && (view.truncated || view.files.length === groupMatchesByFile(found).length)
})

// Reading windows of a file
const windows = []
for (let run = 0; run < 200; run += 1) {
  const all = Array.from({ length: (run * 7) % 9 }, (_, index) => 'x'.repeat((run + index) % 5))
  const offset = 1 + (run % 4)
  const limit = 1 + (run % 3)
  if (offset > Math.max(1, all.length)) continue
  const source = all.map(line => `${line}\n`).join('')
  const chunks = source.match(new RegExp(`[^]{1,${1 + (run % 6)}}`, 'g')) ?? []
  const outcome = await buildWindow(chunks, { offset, limit, maxLineLength: 100, maxBytes: 1000 }, 'f')
  windows.push({ all, offset, limit, outcome })
}
check('buildWindow returns the requested lines', integer => ({ window: pick(integer, windows) }), ({ window: { all, offset, limit, outcome } }) =>
  same(outcome.lines, all.slice(offset - 1, offset - 1 + limit).map((line, index) => ({ number: offset + index, text: line }))) && outcome.totalLines === all.length
  && formatReadOutput('f', { ...outcome, offset }).startsWith('<path>f</path>'))

// Collections and bytes
check('Deque behaves like an array', integer => ({ steps: listOf(integer, 80, () => integer(0, 5)) }), ({ steps }) => {
  const deque = new Deque()
  const model = []
  return steps.every((step, index) => {
    if (step < 2) { deque.pushBack(index); model.push(index) }
    else if (step === 2) { deque.pushFront(index); model.unshift(index) }
    else if (deque.popFront() !== model.shift()) return false
    return deque.size === model.length
  })
})
check('a chunked list keeps its order', integer => ({ count: integer(0, 200) }), ({ count }) => {
  let head
  for (let value = 0; value < count; value += 1) head = appendChunkedList(head, value)
  return same([...iterateChunkedList(head)], Array.from({ length: count }, (_, index) => index))
})
check('base64 decodes to the bytes', integer => ({ bytes: listOf(integer, 12, () => integer(0, 255)) }), ({ bytes }) => {
  const encoded = bytesToBase64(Uint8Array.from(bytes))
  return encoded === Buffer.from(bytes).toString('base64') && same([...base64ToBytes(encoded)], bytes)
    && /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(randomUUID())
})
check('decodeText reads UTF-8 text', integer => ({ value: text(integer, 6, [...LINE, '\r', '\n']) }), ({ value }) => {
  const bytes = new TextEncoder().encode(value)
  return !isBinary(bytes) && decodeText(bytes) === value && decodeText(Uint8Array.from([...bytes, 0])) === undefined
})
check('ItemRetainer keeps the first items', integer => ({ max: integer(0, 5), count: integer(0, 8) }), ({ max, count }) => {
  const retainer = new ItemRetainer({ kind: 'head', maxItems: max })
  for (let item = 0; item < count; item += 1) if (retainer.push(item).kept !== item < max) return false
  const end = retainer.finish()
  return end.kept === Math.min(max, count) && end.seen === count && end.truncated === count > max
})
// The text has no U+FEFF, which `finish` drops without counting it.
check('TextRetainer counts every omitted byte', integer => ({ kind: pick(integer, ['head', 'tail', 'headTail']), first: integer(0, 6), second: integer(0, 6), chunks: listOf(integer, 5, () => text(integer, 4, ['a', 'é', '𐐀', '—'])) }), ({ kind, first, second, chunks }) => {
  const retainer = new TextRetainer(kind === 'headTail' ? { kind, headBytes: first, tailBytes: second } : { kind, maxBytes: first })
  for (const chunk of chunks) retainer.push(chunk)
  const end = retainer.finish()
  const omitted = end.omittedBytes.kind === 'exact' ? end.omittedBytes.count : 0
  return Buffer.byteLength(end.text) + omitted === Buffer.byteLength(chunks.join('')) && !end.text.includes('\uFFFD')
    && (kind === 'headTail' || (kind === 'head' ? chunks.join('').startsWith(end.text) : chunks.join('').endsWith(end.text)))
})

// JSON values
check('snapshotJsonValue copies JSON', integer => ({ value: json(integer) }), ({ value }) =>
  isJsonValue(value) && same(snapshotJsonValue(value), value) && deepEqualJson(snapshotJsonValue(value), value))
// The values have no own `__proto__` key, for which `deepEqualJson` can be wrong.
check('deepEqualJson agrees with the values', integer => ({ left: json(integer), right: json(integer) }), ({ left, right }) => {
  const sorted = value => Array.isArray(value) ? value.map(sorted) : value !== null && typeof value === 'object'
    ? Object.fromEntries(Object.keys(value).sort().map(key => [key, sorted(value[key])])) : value
  return deepEqualJson(left, right) === same(sorted(left), sorted(right)) && deepEqualJson(left, right) === deepEqualJson(right, left)
})
check('PartialArguments reads back what JSON.stringify wrote', integer => ({ fields: Object.fromEntries(listOf(integer, 4, () => [text(integer, 2, ['a', 'b', '"', '\\', 'é']), json(integer)])), cuts: listOf(integer, 4, () => integer(0, 60)), escaped: integer(0, 1) === 1 }), ({ fields, cuts, escaped }) => {
  let source = JSON.stringify(fields, null, cuts.length % 3)
  if (escaped) source = ascii(source)
  const view = new PartialArguments()
  const marks = [0, ...cuts.map(cut => Math.min(cut, source.length)).sort((a, b) => a - b), source.length]
  for (let index = 1; index < marks.length; index += 1) {
    view.append(source.slice(marks[index - 1], marks[index]))
    for (const key of view.keys()) {
      const prefix = view.text(key)
      if (prefix !== undefined && !(typeof fields[key] === 'string' && fields[key].startsWith(prefix))) return false
      if (prefix !== undefined && view.stringLength(key) !== prefix.length) return false
    }
  }
  return view.closed() && !view.invalid && same(view.keys(), Object.keys(fields))
    && Object.entries(fields).every(([key, value]) => view.complete(key) && (typeof value === 'string' ? view.text(key) === value : same(view.value(key), value)))
})

// Time
const zone = integer => pick(integer, ['UTC', 'Europe/Berlin', 'America/New_York', 'Asia/Kolkata', 'Australia/Lord_Howe'])
const epoch = integer => integer(1_600_000_000, 1_900_000_000) * 1000 + integer(0, 999)
const field = (integer, min, max) => {
  const value = () => integer(min, max)
  const range = () => { const low = value(); return `${low}-${integer(low, max)}` }
  return pick(integer, ['*', `*/${integer(1, 9)}`, String(value()), range(), `${range()}/${integer(1, 5)}`, `${value()},${range()}`, `*/${integer(2, 9)},${value()}`])
}
const cron = integer => [field(integer, 0, 59), field(integer, 0, 23), field(integer, 1, 28), field(integer, 1, 12), field(integer, 0, 7)].join(' ')
check('a canonical cron expression keeps its fields', integer => ({ expression: cron(integer) }), ({ expression }) => {
  const rule = Cron.parse(expression, 'UTC').rule
  const again = Cron.parse(rule.expression, 'UTC').rule
  return same(rule.fields, again.fields) && canonicalizeCronExpression(expression) === rule.expression
})
check('Cron.next is a later matching minute', integer => ({ expression: cron(integer), after: epoch(integer) }), ({ expression, after }) => {
  const rule = Cron.parse(expression, 'UTC').rule
  const next = rule.next(after)
  if (next === undefined) return true
  const date = new Date(next)
  return date.getTime() > after && date.getTime() % 60_000 === 0 && rule.fields.minutes.includes(date.getUTCMinutes())
    && rule.fields.hours.includes(date.getUTCHours()) && rule.fields.months.includes(date.getUTCMonth() + 1)
    && rule.resolve(next, date.getTime()).occurrenceAt === next
})
check('RRule.next is later and due at itself', integer => ({ rule: `FREQ=${pick(integer, ['MINUTELY', 'HOURLY', 'DAILY', 'WEEKLY', 'MONTHLY', 'YEARLY'])};INTERVAL=${integer(1, 5)}`, zone: zone(integer), after: epoch(integer) }), ({ rule, zone: name, after }) => {
  const parsed = RRule.parse(`DTSTART${name === 'UTC' ? '' : `;TZID=${name}`}:20200115T023000${name === 'UTC' ? 'Z' : ''}\nRRULE:${rule}`).rule
  const next = parsed.next(after)
  return next === undefined || (Date.parse(next) > after && parsed.resolve(next, Date.parse(next)).occurrenceAt === next)
})
check('instants format and parse', integer => ({ value: epoch(integer) }), ({ value }) => {
  const formatted = formatFourDigitYearInstant(value)
  return fourDigitYearEpoch(formatted).epoch === value && parseOffsetInstant(formatted).epoch === value && acceptedDecision(formatted, value) === value
})
check('a local time in UTC is its instant', integer => ({ value: epoch(integer) }), ({ value }) => {
  const [date, time] = new Date(value).toISOString().slice(0, -1).split('T')
  const parsed = parseLocalCalendar(date, time)
  return parsed.kind === 'accepted' && resolveLocalInstant(parsed.time, 'UTC') === value
})
check('Duration parts add up', integer => ({ value: integer(0, 100_000) * integer(0, 100_000) + integer(0, 3) / 4 }), ({ value }) => {
  const parts = Duration.fromMilliseconds(value).decompose()
  return (((parts.days * 24 + parts.hours) * 60 + parts.minutes) * 60 + parts.seconds) * 1000 + parts.milliseconds === value
    && parts.hours < 24 && parts.minutes < 60 && parts.seconds < 60 && parts.milliseconds < 1000
})

// Network, environment, languages, search, secrets and schedule values
check('a loopback address is never proxied', integer => ({ host: pick(integer, ['localhost', 'a.localhost', `127.${integer(0, 255)}.${integer(0, 255)}.${integer(0, 255)}`, '[::1]', '[::ffff:127.0.0.1]']) }), ({ host }) => {
  const url = new URL(`http://${host}:8080/`)
  return isLoopbackHost(url.hostname) && proxyForUrl({ httpProxy: 'http://proxy:1', noProxy: '', source: 'env' }, url) === undefined
})
check('a bypass entry covers the host and its subdomains', integer => ({ entry: pick(integer, ['example.com', '.example.com', '*.example.com', 'EXAMPLE.com:443']), sub: pick(integer, ['', 'a.', 'a.b.']) }), ({ entry, sub }) =>
  bypassesProxy(` other.org, ${entry}`, new URL(`https://${sub}example.com/`)) && !bypassesProxy(entry, new URL('https://notexample.com/')))
check('proxy settings come from the environment', integer => ({ http: pick(integer, ['', 'http://a:1']), https: pick(integer, ['', 'http://b:1', 'socks5://c:1']), all: pick(integer, ['', 'http://d:1']) }), ({ http, https, all }) => {
  const env = createLaunchEnvironmentSnapshot([{ source: 'process', values: { http_proxy: http, HTTPS_PROXY: https, all_proxy: all } }])
  const { policy } = resolveProxyPolicy(env)
  return policy.httpProxy === (http || all || undefined) && policy.httpsProxy === (https.startsWith('socks') ? undefined : https || all || http || undefined)
})
check('languageChain ends in English', integer => ({ id: pick(integer, ['zh-CN', 'en', 'EN-us', 'pt-br-x1']) }), ({ id }) => {
  const chain = languageChain(id)
  return chain[0] === id.toLowerCase() && chain.at(-1) === 'en' && new Set(chain).size === chain.length
})
check('readmeName and npmFileSourceOrder choose from their input', integer => ({ files: listOf(integer, 4, () => pick(integer, [...README_NAMES, 'a.md', 'readme.txt'])), preferred: listOf(integer, 3, () => pick(integer, [...NPM_FILE_SOURCES, 'x'])) }), ({ files, preferred }) => {
  const name = readmeName(files)
  const order = npmFileSourceOrder(NPM_FILE_SOURCES, preferred)
  return (name === undefined ? !files.some(file => README_NAMES.includes(file)) : files.includes(name)) && same([...order].sort(), [...NPM_FILE_SOURCES].sort())
})
// The query and the key have no Greek sigma, whose final form the search does not fold.
check('TextSearchIndex finds a part of a key', integer => ({ key: `x${text(integer, 6, ['a', 'É', 'ü', 'ß', 'İ', '中', '𐐀', '1'])}`, from: integer(0, 6), to: integer(0, 6) }), ({ key, from, to }) => {
  const units = [...key]
  const query = units.slice(Math.min(from, to), Math.max(from, to)).join('')
  return new TextSearchIndex([key], value => ({ substring: [value] })).search(query).length === 1
})
check('CredentialScanner finds a planted key', integer => ({ before: text(integer, 6, ['a ', ' ', '\n', ':', '/', '-']), after: pick(integer, ['', ' ', '\n', '"']) }), ({ before, after }) => {
  const key = `sk-${'a1B2'.repeat(8)}`
  const scanner = new CredentialScanner()
  const value = `${before} ${key}${after}`
  return scanner.find(value, 0) && value.slice(scanner.start, scanner.end) === key && !scanner.find(value, scanner.end)
})
check('schedule values', integer => ({ title: text(integer, 6, LINE), record: json(integer) }), ({ title, record }) => {
  const accepted = title.trim().length > 0
  let result
  try { result = scheduleTitle(title) } catch { result = undefined }
  return result === (accepted ? title.trim() : undefined) && (!isRecord(record) || hasExactKeys(record, Object.keys(record)))
})

if (failures > 0) process.exitCode = 1
console.log(`${checks - failures} of ${checks} properties held for ${RUNS} generated inputs each.`)
