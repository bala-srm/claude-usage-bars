export type Limit = { kind: string; percentUsed: number; resetsAt?: string }

declare module 'claude-code' {
  interface PluginState {
    'bala-usage-bars': { limits: Limit[] | null; isOff: boolean }
  }
}
