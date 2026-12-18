import { atom, read, update } from 'claude-code'
import type { Register } from 'claude-code'

import type { Limit } from '../types'


// The latest figures Claude Code has for your plan's limits (null = not read yet).
const limits = atom({ plugin: 'bala-usage-bars', key: 'limits' } as const, null)
// Whether you switched the bars off; also saved in $.store so it sticks.
const isOff = atom({ plugin: 'bala-usage-bars', key: 'isOff' } as const, false)

const REFRESH_MS = 5 * 60 * 1000
const BAR_CELLS = 20
const WINDOWS = [
  { kind: 'five_hour', label: '5-hour' },
  { kind: 'seven_day', label: 'Weekly' },
]

function colorFor(percentUsed: number): string {
  if (percentUsed > 85) return '#e5534b' // red
  if (percentUsed >= 60) return '#d4a72c' // amber
  return '#3fb950' // green
}

function timeUntil(resetsAt: string | undefined, now: number): string {
  if (!resetsAt) return 'reset time unknown'
  const ms = Date.parse(resetsAt) - now
  if (!(ms > 0)) return 'resetting now'
  const mins = Math.ceil(ms / 60000)
  const days = Math.floor(mins / 1440)
  const hours = Math.floor((mins % 1440) / 60)
  const rest = mins % 60
  if (days > 0) return `resets in ${days}d ${hours}h`
  if (hours > 0) return `resets in ${hours}h ${rest}m`
  return `resets in ${rest}m`
}

export const register: Register = on => {
  let stopTimer: (() => void) | undefined

  on('session.start', async ($, e, next) => {
    await $.command.register({
      name: 'bala-usage-bars',
      description: 'Turn the plan usage bars on or off (on / off / blank to toggle)',
    })
    const saved = (await $.store.get('isOff')) === true
    await update($, isOff, () => saved)

    const refresh = async () => {
      const { rateLimits } = await $.session.usage()
      await update($, limits, () => rateLimits)
    }
    await refresh()
    stopTimer?.()
    stopTimer = $.clock.every(REFRESH_MS, () => void refresh())

    return next(e)
  })

  on('session.end', ($, e, next) => {
    stopTimer?.()
    stopTimer = undefined

    return next(e)
  })

  on('command.run', { command: 'bala-usage-bars' }, async ($, e) => {
    const arg = e.args.trim().toLowerCase()
    const wasOff = await read($, isOff)
    const nowOff = arg === 'off' ? true : arg === 'on' ? false : !wasOff
    await update($, isOff, () => nowOff)
    await $.store.set('isOff', nowOff)

    return {
      text: nowOff
        ? 'Usage bars are off. Type /bala-usage-bars to turn them back on.'
        : 'Usage bars are on.',
    }
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (e.props.hasSurvey || (await read($, isOff))) {
      return next(e)
    }

    const { Box, Text } = $.ui.resolve(e)
    const list: Limit[] | null = await read($, limits)
    const now = await $.clock.now()
    const rows = WINDOWS.map(w => ({ ...w, limit: list?.find(l => l.kind === w.kind) }))

    if (rows.every(r => !r.limit)) {
      return (
        <Text dimColor>
          Plan usage: no reading yet (it arrives with Claude's next reply; checked every 5 min)
        </Text>
      )
    }

    return (
      <Box flexDirection="column">
        {rows.map(({ label, limit }) => {
          if (!limit) {
            return <Text dimColor>{label.padEnd(7)} not reported</Text>
          }
          const used = Math.max(0, Math.min(100, limit.percentUsed))
          const filled = Math.round((used / 100) * BAR_CELLS)
          const color = colorFor(limit.percentUsed)
          const usedPct = Math.round(limit.percentUsed)
          const left = Math.max(0, 100 - usedPct)

          return (
            <Box>
              <Text>{label.padEnd(7)} </Text>
              <Text color={color}>{'━'.repeat(filled)}</Text>
              <Text dimColor>{'━'.repeat(BAR_CELLS - filled)}</Text>
              <Text>
                {' '}
                {usedPct}% used · {left}% left ·{' '}
              </Text>
              <Text dimColor>{timeUntil(limit.resetsAt, now)}</Text>
            </Box>
          )
        })}
      </Box>
    )
  })
}
