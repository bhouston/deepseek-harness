/**
 * Browser-safe Workspace path and display helpers.
 * @module @deepseek-ai/dsh-util-workspace-path
 */
import { sessionFileAddress } from './file-address.ts'

/**
 * Resolve a local working directory from a projection and its fallback.
 * @param projected - Value received from the Session projection stream.
 * @param fallback - Original project directory or a previously listed value.
 * @returns A projected string, otherwise the fallback.
 * @ensures typeof projected !== 'string' || result === projected
 * @ensures typeof projected === 'string' || result === fallback
 */
export function resolveWorkingDirectory(projected: unknown, fallback: string | undefined): string | undefined {
  return typeof projected === 'string' ? projected : fallback
}

/**
 * Read one local directory from a Session's catalog row without opening the Session.
 * @param list - Catalog rows; a row carries the Session's projection values once any are known.
 * @param id - Session whose paths the caller resolves.
 * @returns The row's projected working directory, otherwise its original project directory; undefined without a row.
 */
export function listedWorkingDirectory<Id extends string>(
  list: { readonly byId: Readonly<Partial<Record<Id, { cwd?: string; projectionValues?: { workingDirectory?: unknown } }>>> },
  id: Id,
): string | undefined {
  // An id may equal an inherited property name such as `toString`, which is not a row.
  const row = Object.hasOwn(list.byId, id) ? list.byId[id] : undefined
  return resolveWorkingDirectory(row?.projectionValues?.workingDirectory, row?.cwd)
}

/**
 * Whether a path uses a Windows drive or UNC prefix.
 * @ensures result === (/^[A-Za-z]:[/\\]/.test(value) || value.startsWith('\\\\'))
 */
function isWindowsStylePath(value: string): boolean {
  return /^[A-Za-z]:[/\\]/.test(value) || value.startsWith('\\\\')
}

/**
 * Drop the trailing `/` characters of a path.
 * @param path - path in any spelling.
 * @returns the path up to its last other character.
 * @ensures path.startsWith(result) && !result.endsWith('/')
 * @ensures implies(!path.endsWith('/'), result === path)
 * @ensures implies(result === path, !path.endsWith('/'))
 */
function withoutTrailingSlashes(path: string): string {
  let end = path.length
  /**
   * @invariant 0 <= end && end <= path.length
   * @invariant implies(!path.endsWith('/'), end === path.length)
   * @decreases end
   */
  while (end > 0 && path[end - 1] === '/') end -= 1
  return path.slice(0, end)
}

/**
 * Drop the trailing `/` and `\\` characters of a path.
 * @param path - path in any spelling.
 * @returns the path up to its last other character.
 * @ensures path.startsWith(result)
 * @ensures result === '' || path[result.length - 1] !== '/' && path[result.length - 1] !== '\\'
 * @ensures path === '' || path[path.length - 1] === '/' || path[path.length - 1] === '\\' || result === path
 */
function withoutTrailingSeparators(path: string): string {
  let end = path.length
  /**
   * @invariant 0 <= end && end <= path.length
   * @invariant path === '' || path[path.length - 1] === '/' || path[path.length - 1] === '\\' || end === path.length
   * @decreases end
   */
  while (end > 0 && (path[end - 1] === '/' || path[end - 1] === '\\')) end -= 1
  return path.slice(0, end)
}

/**
 * Whether a path is absolute in either spelling the Host accepts: POSIX (`/a/b`) or Windows drive or UNC.
 * @param path - the path to classify.
 * @returns `true` for an absolute path; `false` for a Workspace-relative one.
 * @ensures implies(path.startsWith('/'), result)
 * @ensures implies(path.startsWith('\\\\'), result)
 * @ensures implies(result && !path.startsWith('/') && !path.startsWith('\\\\'), path.length >= 3 && path[1] === ':' && (path[2] === '/' || path[2] === '\\'))
 * @ensures implies(/^[A-Za-z]:[/\\]/.test(path), result)
 */
export function isAbsoluteWorkspacePath(path: string): boolean {
  return path.startsWith('/') || isWindowsStylePath(path)
}

/**
 * Drop leading separators and leading `./` segments, in either separator spelling.
 * @ensures path.endsWith(result)
 * @ensures implies(path !== '' && path[0] !== '/' && path[0] !== '\\' && path[0] !== '.', result === path)
 */
function withoutLeadingDotSegments(path: string): string {
  let start = 0
  /**
   * @invariant 0 <= start && start <= path.length
   * @invariant start === 0 || path[0] === '/' || path[0] === '\\' || path[0] === '.'
   * @decreases path.length - start
   */
  while (start < path.length) {
    const separator = path[start] === '.' ? start + 1 : start
    if (separator >= path.length || (path[separator] !== '/' && path[separator] !== '\\')) break
    start = separator + 1
  }
  return path.slice(start)
}

/**
 * Resolve a Workspace-relative path into the Host-facing spelling used by path operations.
 * @param cwd - Session Workspace root, when known.
 * @param path - Absolute or Workspace-relative path; leading `./` segments are dropped when joining.
 * @returns an absolute path when a Workspace root is available, otherwise the original path.
 * @ensures implies(cwd === undefined || cwd === '', result === path)
 * @ensures implies(path.startsWith('/') || path.startsWith('\\\\'), result === path)
 * @ensures result.length > 0 || path === ''
 */
export function resolveWorkspacePath(cwd: string | undefined, path: string): string {
  if (isAbsoluteWorkspacePath(path)) return path
  if (cwd === undefined || cwd === '') return path
  const separator = isWindowsStylePath(cwd) && cwd.includes('\\') ? '\\' : '/'
  const base = withoutTrailingSeparators(cwd)
  const relative = withoutLeadingDotSegments(path)
  return `${base}${separator}${relative}`
}

/**
 * Whether a path under a root keeps that root's spelling: a Windows drive or
 * UNC root matches regardless of case, a POSIX root only exactly.
 * @param root - the root, `/`-separated and without a trailing separator.
 * @returns whether a comparison of the two prefixes ignores case.
 * @ensures result === (/^[A-Za-z]:\//.test(root) || root.startsWith('//'))
 */
function caselessRoot(root: string): boolean {
  return /^[A-Za-z]:\//.test(root) || root.startsWith('//')
}

/**
 * The part of an absolute `/`-separated path below a root, as spelled after the
 * root's separator. Segments are not inspected: a caller decides what a `.`,
 * `..`, or empty segment means for it.
 * @param root - the root, in either separator spelling.
 * @param path - the `/`-separated absolute path.
 * @returns the rest of the path, or `undefined` when it is not under the root.
 * @ensures implies(result !== undefined, path.endsWith(result))
 * @ensures implies(result !== undefined, result.length < path.length)
 * @ensures implies(result !== undefined && root === '/', path === '/' + result)
 * @ensures implies(root === '/', (result !== undefined) === path.startsWith('/'))
 */
export function relativePathUnder(root: string, path: string): string | undefined {
  const prefix = `${root.replace(/\\/g, '/').replace(/\/+$/, '')}/`
  const head = path.slice(0, prefix.length)
  const under = caselessRoot(prefix) ? head.toLowerCase() === prefix.toLowerCase() : head === prefix
  return under ? path.slice(prefix.length) : undefined
}

/**
 * The path of an absolute directory relative to a workspace root, as a tree
 * keys one: separators normalized, trailing ones dropped, and `.` segments —
 * which name the directory they sit in — removed.
 *
 * Everything a tree cannot look up by name is `undefined`: a relative spelling,
 * a path outside the root, the root itself, and an empty or `..` segment, whose
 * target is a directory the listing never names.
 * @param root - the workspace root, in either separator spelling.
 * @param path - the absolute directory path, or `undefined` for none.
 * @returns the `/`-separated path under the root, or `undefined`.
 */
export function relativeDirectoryUnder(root: string, path: string | undefined): string | undefined {
  if (path === undefined) return undefined
  const normalized = path.replace(/\\/g, '/')
  if (!isAbsoluteWorkspacePath(normalized)) return undefined
  const named = normalized.split('/').filter(part => part !== '.')
  const below = relativePathUnder(root, named.join('/'))
  if (below === undefined) return undefined
  const relative = withoutTrailingSlashes(below)
  if (relative === '') return undefined
  const parts = relative.split('/')
  return parts.some(part => part === '' || part === '..') ? undefined : relative
}

/**
 * Abbreviate a POSIX home directory for display.
 * @param path - Absolute or already-short display path.
 * @param home - Host account home; absent skips abbreviation.
 * @returns `~` or `~/…` for the POSIX home and its descendants, otherwise `path`.
 * @ensures implies(home === undefined || home === '', result === path)
 * @ensures implies(/^[A-Za-z]:[/\\]/.test(path) || path.startsWith('\\\\'), result === path)
 * @ensures result === path || result.startsWith('~')
 * @ensures implies(result !== path, result.length <= path.length)
 * @ensures implies(home !== undefined && !home.endsWith('/') && home !== '' && path === home && home.startsWith('/'), result === '~')
 */
export function abbreviateHomePath(path: string, home?: string): string {
  if (home === undefined || home === '') return path
  if (isWindowsStylePath(path) || isWindowsStylePath(home)) return path
  const root = withoutTrailingSlashes(home)
  if (root === '' || root === '/') return path
  if (withoutTrailingSlashes(path) === root) return '~'
  if (path.startsWith(`${root}/`)) return `~${path.slice(root.length)}`
  return path
}

/**
 * Read the final non-empty segment of a Workspace path for display.
 * Workspace-label surfaces use this helper instead of deriving another basename.
 * @param path - Workspace directory path using POSIX or Windows separators.
 * @returns the final segment, or an empty string for a separator-only path.
 * @ensures implies(!path.includes('/') && !path.includes('\\'), result === path)
 * @ensures result.length <= path.length
 * @ensures implies(path !== '' && path[path.length - 1] !== '/' && path[path.length - 1] !== '\\', path.endsWith(result))
 */
export function workspaceTitleOf(path: string): string {
  const trimmed = withoutTrailingSeparators(path)
  const separator = Math.max(trimmed.lastIndexOf('/'), trimmed.lastIndexOf('\\'))
  return trimmed.slice(separator + 1)
}

/**
 * Split a path for display: the directories through their last separator, and
 * the final segment after it. Both `/` and `\` separate, so a Windows path
 * splits where its own segments end; trailing separators are dropped first, so
 * a directory path names its own last segment. A path with no separator, or a
 * separator-only path, is all name.
 * @param path - file or directory path using POSIX or Windows separators.
 * @returns the directory prefix (possibly empty) and the final segment.
 * @ensures implies(!path.includes('/') && !path.includes('\\'), result.directory === '' && result.name === path)
 */
export function pathPartsOf(path: string): { readonly directory: string; readonly name: string } {
  const trimmed = withoutTrailingSeparators(path)
  if (trimmed === '') return { directory: '', name: path }
  const cut = Math.max(trimmed.lastIndexOf('/'), trimmed.lastIndexOf('\\')) + 1
  return { directory: trimmed.slice(0, cut), name: trimmed.slice(cut) }
}

export * from './file-address.ts'

/**
 * The address of a file as a caller holds its path. The address carries the
 * absolute path whenever one is known, so it names the same file after the
 * Session's directory moves: an absolute path is kept, and a relative path is
 * joined to `cwd`.
 * @param sessionId - the Session the path is read in.
 * @param cwd - the directory that Session works in, when known.
 * @param path - absolute path or path relative to `cwd`, in either separator spelling.
 * @param hostId - non-local execution host identifier; omit for the local filesystem.
 * @returns the `dsh-resource://file/session/…` address.
 * @ensures result.startsWith('dsh-resource://file/session/')
 */
export function fileAddressFor(
  sessionId: string,
  cwd: string | undefined,
  path: string,
  hostId?: string,
): string {
  return sessionFileAddress(sessionId, resolveWorkspacePath(cwd, path), hostId)
}

/**
 * Strip the workspace root from a workspace-rooted absolute path (display only).
 * @param text - the path to shorten.
 * @param cwd - session workspace root; absent or empty leaves the path unchanged.
 * @returns the path relative to the workspace root, or unchanged when it is not rooted there.
 * @ensures implies(cwd === undefined || cwd === '', result === text)
 * @ensures text.endsWith(result)
 * @ensures implies(cwd === '/', result === (text.startsWith('/') || text.startsWith('\\') ? text.slice(1) : text))
 */
export function relativizeToCwd(text: string, cwd: string | undefined): string {
  if (cwd === undefined || cwd === '') return text
  const root = withoutTrailingSeparators(cwd)
  if (text.startsWith(`${root}/`) || text.startsWith(`${root}\\`)) return text.slice(root.length + 1)
  return text
}

/**
 * Address a decoded absolute file path through the authenticated file route.
 * @param base - HTTP(S) application base, including its deployment prefix, or `dsh-app://app/`.
 * @param path - Native file path; URL escapes in authored Markdown must already be decoded.
 * @returns File URL, or undefined for unsupported transports and non-absolute paths.
 */
export function fileMediaUrl(base: string, path: string): string | undefined {
  if ((!/^https?:/u.test(base) && !base.startsWith('dsh-app://app/')) || !isAbsoluteWorkspacePath(path)
    || /^[/\\]{2}/u.test(path) || /[\u0000-\u001f\u007f]/u.test(path)) return undefined
  return new URL(`api/file?path=${encodeURIComponent(path)}`, base).href
}
