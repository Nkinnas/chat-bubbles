import { expect, mock, test } from 'claude-code/testing'
import type { On } from 'claude-code'

import { SETTINGS_CHECK_MS } from '../hooks/register'

// A saved settings file shows without a message: the mod looks at the file's
// save time every SETTINGS_CHECK_MS and reads it again only when that moved.

function settingsFile(on: On, start: { text: string; mtimeMs: number }) {
  const file = { ...start, reads: 0, looks: 0, redraws: 0 }
  // The rest of the engine a session start reaches.
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('command.register', () => ({ value: { command: 'bubbles' } }))
  on('tool.register', (_, e) => ({ value: { tool: `mcp__chat-bubbles__${(e as { name?: string }).name ?? ''}` } }))
  on('config.list', () => ({ value: [] }))
  on('process.run', () => ({ value: { exitCode: 1, stdout: '', stderr: '', isStdoutTruncated: false, isStderrTruncated: false, stream: 'stdout' as const } }))
  const isSettings = (e: unknown) => /bubbles-settings\.txt$/.test(String((e as { path?: unknown }).path))
  on('fs.read', (_, e, next) => {
    if (!isSettings(e)) return next(e)
    file.reads++

    return { value: file.text }
  })
  on('fs.stat', (_, e, next) => {
    if (!isSettings(e)) return next(e)
    file.looks++

    return { value: { kind: 'file' as const, size: file.text.length, mtimeMs: file.mtimeMs, isLink: false } }
  })
  on('ui.invalidate', () => {
    file.redraws++

    return { value: undefined }
  })

  return file
}

test('a save is picked up within a second, with no message sent', async ($, on) => {
  const clock = mock.clock(on, { now: 1_000_000 })
  mock.store(on)
  const file = settingsFile(on, { text: 'my bubble = red\n', mtimeMs: 1 })
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  const readsAtStart = file.reads

  // Nothing saved: the time is looked at, the text is not read again.
  await clock.advance(SETTINGS_CHECK_MS * 3)
  expect(file.looks >= 3).toBe(true)
  expect(file.reads).toBe(readsAtStart + 1) // the first look notes the time once
  const redrawsBefore = file.redraws

  // Saved with a new colour: read and redrawn on the next look.
  file.text = 'my bubble = teal\n'
  file.mtimeMs = 2
  await clock.advance(SETTINGS_CHECK_MS)
  expect(file.reads).toBe(readsAtStart + 2)
  expect(file.redraws).toBe(redrawsBefore + 1)

  // Saved with the same words: read, but nothing to redraw.
  file.mtimeMs = 3
  await clock.advance(SETTINGS_CHECK_MS)
  expect(file.reads).toBe(readsAtStart + 3)
  expect(file.redraws).toBe(redrawsBefore + 1)
})

test('/bubblestheme opens the list of looks, and Enter on one writes it to the file', async ($, on) => {
  mock.clock(on, { now: 1_000_000 })
  mock.store(on)
  const file = settingsFile(on, { text: 'look = spooky\n\n[spooky]\nmy bubble = red\n\n[new years]\nmy bubble = teal\n', mtimeMs: 1 })
  const opened: unknown[] = []
  const closed: unknown[] = []
  on('ui.open', (_, e) => {
    opened.push(e)

    return { value: { isPlaced: true } }
  })
  on('ui.close', (_, e) => {
    closed.push(e)

    return { value: undefined }
  })
  on('fs.write', (_, e) => {
    file.text = String((e as { text?: unknown }).text)
    file.mtimeMs++

    return { value: undefined }
  })
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })

  const ran = await $.command.run({
    command: 'bubblestheme',
    args: '',
    origin: { kind: 'composer' },
    presentation: { isFullscreen: false, columns: 100 },
  })
  expect(String((ran as { text?: unknown }).text)).toContain('arrow keys')
  expect(opened).toEqual([{ id: 'bubbles-looks', title: 'Bubble looks', focus: true, closeOnEscape: true, rows: 4 }])

  const ui = await $.ui.mount({ plugin: 'chat-bubbles', surface: 'terminal', component: 'Pane', requestId: 'bubbles-looks', props: {} } as never)
  const buttons = (await ui.findAll({ type: 'Button' })) as { key?: string; props?: { key?: string; autoFocus?: boolean } }[]
  expect(buttons.length).toBe(2)
  await ui.press({ key: 'look-new-years' })
  expect(file.text.startsWith('look = new years\n')).toBe(true)
  expect(closed.length).toBe(1)
})
