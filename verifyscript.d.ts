// Stand-ins for workspace packages outside the checked folders: plugin wiring,
// sessions, settings, storage and remote hosts. They keep the program small.
// The types that contracts can mention are copies of the originals.
declare module '@deepseek-ai/schemastery' {
  const z: any
  type z<T = any> = any
  namespace z {
    type infer<T> = any
  }
  export default z
}
declare module '@deepseek-ai/cordis' {
  export class Context { static [key: string]: any }
  export interface Context {
    [key: string]: any
    sessionController: { [key: string]: any; list(): any }
    get(name: string): any
    inject(names: any, callback: (ctx: Context) => any): any
    on(name: string, listener: (...args: any[]) => any): any
    effect(callback: () => any, name?: string): any
  }
  export interface Events { [key: string]: any }
  export interface Fiber { [key: string]: any }
  export class Service { constructor(...args: any[]); [key: string]: any; static [key: string]: any }
  export class FiberError extends Error {}
  export type Volatile<T> = T
  export const symbols: any
}
declare module '@deepseek-ai/dsh-agent' {
  export type Agent = any
}
declare module '@deepseek-ai/dsh-attachment' {
  export { AttachmentError } from '@deepseek-ai/dsh-attachment-error'
  export type AttachmentId = any
  export type AttachmentStore = any
  export type ImageAttachmentRef = any
  export type ImageMediaType = 'image/png' | 'image/jpeg' | 'image/webp' | 'image/gif'
}
declare module '@deepseek-ai/dsh-exec-host' {
  export type ExecHostContext = any
  export type ExecHostErrorCode = any
  export type ExecHostExecResult = any
  export type ExecHostHandle = any
  export type ExecHostRegistry = { [key: string]: any; define<A, B>(run: any, options?: any): any }
  export type ExecHostRemoteFailure = any
  export type ExecHostRunner<A = any, B = any, D = any> = (ctx: any, ...args: any[]) => any
}
declare module '@deepseek-ai/dsh-exec-host-policy' {
  const policy: any
  export default policy
}
declare module '@deepseek-ai/dsh-llm' {
  export { HarnessError } from '@deepseek-ai/dsh-error'
  export const createUserMessage: any
  export type ContentBlock = any
  export type ContextFormed<T = any> = any
}
declare module '@deepseek-ai/dsh-llm/types' {
  export type MessageId = import('@deepseek-ai/dsh-brand').Branded<'MessageId'>
  export interface ContextFormedMap { [key: string]: any }
}
declare module '@deepseek-ai/dsh-sandbox-policy' {
  export interface SandboxPolicyService { [key: string]: any; resolve(request: { session?: any; parent?: any }): any }
}
declare module '@deepseek-ai/dsh-session' {
  export type SessionId = import('@deepseek-ai/dsh-brand').Branded<'SessionId'>
}
declare module '@deepseek-ai/dsh-session/types' {
  export type SessionId = import('@deepseek-ai/dsh-brand').Branded<'SessionId'>
}
declare module '@deepseek-ai/dsh-session-persistence' {
  export class SessionPersistenceNotFoundError extends Error {}
}
declare module '@deepseek-ai/dsh-spill' {
  export type SaveTextSpill = any
  export type SpillRef = { readonly locator: string; readonly retrievalHint: string }
}
declare module '@deepseek-ai/dsh-storage-domain' {
  export const defineDomain: any
  export function domainTable<K, V>(schema: any): any
  export type Domain<T = any> = any
}
declare module '@deepseek-ai/dsh-subagent' {
  export const delegationDepthOf: any
}
declare module '@deepseek-ai/dsh-subprocess' {
  export type SubprocessHandle = any
  export type SubprocessOutcome = any
  export type SubprocessRuntime = any
  export type SubprocessSpawnSpec = any
}
declare module '@deepseek-ai/dsh-tools' {
  export interface FileLocation { path: string; line?: number }
  export interface FileDiff { path: string; oldText: string | null; newText: string }
  export interface GenericCallView {
    card: 'generic'
    title: string
    kind?: 'read' | 'edit' | 'delete' | 'move' | 'search' | 'execute' | 'fetch' | 'other'
    rawInput?: unknown
    content?: any[]
    locations?: FileLocation[]
  }
  export interface DiffCallView { card: 'diff'; title: string; diffs: FileDiff[]; locations?: FileLocation[] }
  export type ToolCallView = any
  export interface DiffResultView { card: 'diff'; title?: string; diffs: FileDiff[] }
  export interface SearchLineMatch { lineNumber: number; line: string }
  export interface SearchFileMatches { path: string; matches: SearchLineMatch[] }
  export type SearchResultView =
    | { card: 'search'; shape: 'matches'; title?: string; files: SearchFileMatches[]; truncated: boolean; total: number }
    | { card: 'search'; shape: 'paths'; title?: string; paths: string[]; truncated: boolean; total: number }
  export interface ReadResultView {
    card: 'read'
    title?: string
    path: string
    offset: number
    lines: { number: number; text: string }[]
    totalLines: number
    lang?: string
    content?: any[]
  }
  export class HostUnavailableError extends Error {}
  export class ToolArgsError extends Error { constructor(violations: string[]); readonly violations: string[] }
  export class ToolContextUnavailableError extends Error {}
  type Callback = (...args: any[]) => any
  export const defineTool: (tool: {
    [key: string]: any
    execute?: Callback
    presentCall?: Callback
    presentResult?: Callback
    output?: { [key: string]: any; render?: Callback; presentationMeta?: (args: any, value: { [key: string]: any; lines: { number: number; text: string }[]; cancelled: any; affectedPaths: any; operations: any }) => any }
  }) => any
  export type InferValue<T> = {
    [key: string]: any
    cancelled: boolean
    affectedPaths: string[]
    operations: { [key: string]: any; index: number; kind: string; path: string; destination?: string; patchLine: number; status: string; changes?: { path: string; before: string | null; after: string | null }[] }[]
  }
  export type PostToolDecision = any
  export type ToolDefinition = any
  export type ToolExecution = any
  export type ToolExecutionResult = any
  export type ToolHostTarget = any
  export type ToolResult = any
  export type ToolRunContext = any
}
declare module '@deepseek-ai/dsh-typert-protocol' {
  export const Remote: any
  export class RemoteError extends Error { constructor(...args: any[]); readonly code: string }
  export class TypertRemoteService { constructor(...args: any[]); [key: string]: any }
}
declare module '@deepseek-ai/dsh-workspace' {
  export type SessionActivity = any
  export type Workspace = any
}
declare module '@deepseek-ai/dsh-workspace/types' {
  export type WorkspaceId = any
}
declare module '@deepseek-ai/dsh-agent-preset-registry' {}
declare module '@deepseek-ai/dsh-api-session-controller' {}
declare module '@deepseek-ai/dsh-session-title' {}
declare module '@deepseek-ai/dsh-system-prompt' {}
declare module '@deepseek-ai/dsh-user-approval' {}
declare module '@deepseek-ai/dsh-working-directory' {}
