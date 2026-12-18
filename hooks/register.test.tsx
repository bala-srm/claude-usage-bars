import { expect, test } from 'claude-code/testing'

const BAND = {
  plugin: 'bala-usage-bars',
  component: 'AbovePrompt',
  props: {
    hasSurvey: false,
    isCollapsed: false,
    isWorking: false,
    maxRows: 10,
    bodyColumns: 100,
    scroll: { offset: 0, bodyRows: 10 },
    view: {},
  },
} as const

const NOW = Date.parse('2026-11-24T10:00:00Z')

function engine(on: any, store: Record<string, unknown>) {
  on('command.register', () => ({ value: { command: 'bala-usage-bars' } }))
  on('store.get', (_: unknown, e: any) => ({ value: store[e.key] }))
  on('store.set', (_: unknown, e: any) => ((store[e.key] = e.value), { value: undefined }))
  on('clock.now', () => ({ value: NOW }))
  on('session.usage', () => ({
    value: {
      startedAt: NOW,
      context: { percent: 10 },
      rateLimits: [
        { kind: 'five_hour', percentUsed: 72, resetsAt: '2026-11-24T12:14:00Z' },
        { kind: 'seven_day', percentUsed: 40.5, resetsAt: '2026-11-27T15:00:00Z' },
      ],
    },
  }))
  on('session.start', (_: unknown, e: any) => ({ cwd: e.cwd }))
}

test('draws both bars with used, left and reset time', async ($, on) => {
  engine(on, {})
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })

  for (const surface of ['terminal', 'desktop', 'vscode', 'mobile'] as const) {
    const ui = await $.ui.mount({ ...BAND, surface })
    expect((await ui.find({ type: 'Text', text: /72% used · 28% left/ }))?.text).toBeTruthy()
    expect((await ui.find({ type: 'Text', text: /resets in 2h 14m/ }))?.text).toBeTruthy()
    expect((await ui.find({ type: 'Text', text: /41% used · 59% left/ }))?.text).toBeTruthy()
    expect((await ui.find({ type: 'Text', text: /resets in 3d 5h/ }))?.text).toBeTruthy()
    await ui.unmount()
  }
})

test('/bala-usage-bars off hides the band and is remembered', async ($, on) => {
  const store: Record<string, unknown> = {}
  engine(on, store)
  on('ui.render', ($: any, e: any) => {
    const { Text } = $.ui.resolve(e)
    return <Text>engine</Text>
  })
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  const r = await $.command.run({ command: 'bala-usage-bars', args: 'off' })
  expect(store.isOff).toBe(true)

  const ui = await $.ui.mount({ ...BAND, surface: 'terminal' })
  expect((await ui.find({ type: 'Text' }))?.text).toBe('engine')
  await ui.unmount()
})
