// Stand-ins for workspace packages that the checked files use for plugin
// wiring, settings, remote hosts and model messages. No contract mentions them.
declare module '@deepseek-ai/schemastery'
declare module '@deepseek-ai/dsh-exec-host'
declare module '@deepseek-ai/dsh-exec-host-policy'
declare module '@deepseek-ai/dsh-llm'
declare module '@deepseek-ai/cordis' {
  export interface Context { [key: string]: any }
  export interface Events { [key: string]: any }
  export interface Fiber { [key: string]: any }
  export class Service { constructor(...args: any[]); [key: string]: any }
  export class FiberError extends Error {}
  export type Volatile<T> = T
  export const symbols: any
  export const getTraceable: any
}
