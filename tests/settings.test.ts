import { expect, test } from 'claude-code/testing'

import { darkerOf } from '../hooks/settings'
import { colorOf, forDarkText, forWhiteText, lookName, lookNames, luminance, mix, parseSettings, pickedLook, withLook } from '../hooks/settings'
import { bubbleEdges, choiceOf, shapeName } from '../hooks/shape'
import { statusText } from '../hooks/register'
import { IDLE_TICK_MS, IDLE_WIDTH, LOGO_KINDS, LOGO_STEP_MS, MASCOT_MOVES, idleRows, logoFrame, lowered } from '../hooks/typing'
import { HOPS, MASCOT_PERIOD_MS, MASCOT_STEP_MS, MASCOT_WIDTH, STEP_MS, hop, mascotRows } from '../hooks/typing'

// The settings text file: bubbles-settings.txt.

test('a file sets colours and switches; notes and unknown lines are skipped', () => {
  const got = parseSettings(
    ['# a note', '', 'claude bubble = purple', 'My Bubble: #1e8e3e', 'style = Round', 'tail = off', 'detail = on', 'nonsense = 4', 'no equals sign'].join('\r\n'),
  )
  expect(got).toEqual({ claude: '#4A148C', you: '#1E8E3E', style: 'round', tail: false, detail: true })
})

test('default, gray, an empty value and a bad colour all mean the original colour', () => {
  expect(parseSettings('claude bubble = default\nmy bubble = \n')).toEqual({})
  expect(colorOf('gray')).toBe(undefined)
  expect(colorOf('not a colour')).toBe(undefined)
  expect(colorOf('abc')).toBe('#AABBCC')
  expect(colorOf('5e35b1')).toBe('#5E35B1')
})

test('a colour is shaded only as far as its text needs', () => {
  // Purple already carries white text: unchanged.
  expect(forWhiteText('#5E35B1')).toBe('#5E35B1')
  // Yellow does not: darkened until it does.
  expect(luminance(forWhiteText('#FFFF00')) <= 0.18).toBe(true)
  // Dark text needs a pastel.
  expect(luminance(forDarkText('#5E35B1')) >= 0.62).toBe(true)
  expect(mix('#000000', '#FFFFFF', 0.5)).toBe('#808080')
})

// This copy's own round style: picked as "round", drawn with quadrant blocks.
test('"round" picks the curved style, "step" the one made of plain blocks', () => {
  expect(choiceOf('round')).toBe('rounded')
  expect(choiceOf('Rounded')).toBe('rounded')
  expect(choiceOf('pill')).toBe('pill')
  expect(choiceOf('nope')).toBe(undefined)
  expect(choiceOf('step')).toBe('step')
  expect(shapeName('rounded')).toBe('round')
  expect([...bubbleEdges('rounded', 5, 'sent').top].length).toBe(5)
  expect(bubbleEdges('step', 8, 'sent')).toEqual({ top: '▗▟████▙▖', bottom: '▝▜████▛▘', tailAt: 'none' })
  expect(bubbleEdges('step', 4, 'received')).toEqual({ top: '▗▟▙▖', bottom: '▝▜▛▘', tailAt: 'none' })
  expect(bubbleEdges('step', 3, 'sent').top).toBe('▄▄▄')
})

// The typing dots bounce: a dot rises as it brightens and drops as it dims.
test('a typing dot hops up at its peak and rests on the line otherwise', () => {
  expect(hop(0, 0)).toBe(2)
  expect(hop(1, 0)).toBe(0)
  expect(hop(1, STEP_MS)).toBe(2)
  expect(hop(2, 2 * STEP_MS)).toBe(2)
  expect(hop(0, 150)).toBe(1)
  expect(hop(0, 3 * STEP_MS)).toBe(0)
  expect(HOPS.length).toBe(3)
})

test('round is rounded corners and nothing else: no tail on either side', () => {
  const plain = { top: '\u{1FB4A}▅▅▅▅\u{1FB3F}', bottom: '\u{1FB65}\u{1FB84}\u{1FB84}\u{1FB84}\u{1FB84}\u{1FB5A}', tailAt: 'none' }
  expect(bubbleEdges('rounded', 6, 'sent', true)).toEqual(plain)
  expect(bubbleEdges('rounded', 6, 'received', true)).toEqual(plain)
  expect(bubbleEdges('rounded', 6, 'sent', false)).toEqual(plain)
})

test('the file sets text style, widths and the typing animation', () => {
  const got = parseSettings(
    ['my text = white', 'my text bold = on', 'bubble width = 60%', 'max text width = 50', 'typing = mascot', 'mascot colour = teal'].join('\n'),
  )
  expect(got).toEqual({ youText: '#FFFFFF', youBold: true, width: 0.6, maxText: 50, typing: 'mascot', mascot: '#00796B' })
  // Out of range or not understood: left unset.
  expect(parseSettings('bubble width = 5\nmax text width = 9000\ntyping = fireworks')).toEqual({})
})

test('the status line says what Claude is doing, and nothing when it is off', () => {
  const base = { isOn: true, move: 'think', isJustDone: false } as const
  expect(statusText({ ...base, isOn: false, state: 'busy' })).toBe(undefined)
  expect(statusText({ ...base, state: 'busy' })).toMatch(/thinking$/)
  expect(statusText({ ...base, state: 'busy', move: 'type' })).toMatch(/writing$/)
  expect(statusText({ ...base, state: 'busy', move: 'look' })).toMatch(/reading$/)
  expect(statusText({ ...base, state: 'busy', move: 'run' })).toMatch(/running a command$/)
  expect(statusText({ ...base, state: 'waiting', waitingFor: 'permission prompt' })).toMatch(/needs you: permission prompt$/)
  expect(statusText({ ...base, state: 'idle', isJustDone: true })).toMatch(/done!$/)
  expect(statusText({ ...base, state: 'idle' })).toMatch(/your turn$/)
  expect(parseSettings('status line = on').status).toBe(true)
})

test('a saved look is named in letters, numbers and dashes', () => {
  expect(lookName(['pink', 'teal'])).toBe('pink-teal')
  expect(lookName(['My_Look!'])).toBe('my-look')
  expect(lookName(['../..'])).toBe(undefined)
  expect(lookName([])).toBe(undefined)
})

test('saved looks sit in the file; "look" picks one and the lines above them always apply', () => {
  const file = ['look = Night Owl', 'detail = off', 'my bubble = red', '[pink teal]', 'claude bubble = pink', '[night-owl]', 'my bubble = teal', 'style = round'].join('\n')
  expect(parseSettings(file)).toEqual({ detail: false, you: '#00796B', style: 'round' })
  // No look picked, or one that is not there: only the shared lines.
  expect(parseSettings(file.replace('look = Night Owl', 'look = nope'))).toEqual({ detail: false, you: colorOf('red') })
})

test('the Claude logo: five animations, each five cells wide and moving', () => {
  expect(parseSettings('typing = logo').typing).toBe('logo')
  for (let kind = 0; kind < LOGO_KINDS; kind++) {
    const frames = Array.from({ length: 24 }, (_, i) => logoFrame(i * LOGO_STEP_MS, kind))
    for (const f of frames) expect([...f].length).toBe(5)
    expect(new Set(frames).size > 1).toBe(true)
    // 3600 ms is a whole cycle, so the loop has no jump.
    expect(logoFrame(3600, kind)).toBe(logoFrame(0, kind))
  }
  expect(logoFrame(0, 7)).toBe(logoFrame(0, 2))
})

test('every mascot move is nine cells wide, moves, and loops cleanly', () => {
  for (const move of MASCOT_MOVES) {
    const frames = Array.from({ length: 24 }, (_, i) => mascotRows(i * 150, move))
    for (const f of frames) expect(f.map(r => [...r].length)).toEqual([MASCOT_WIDTH, MASCOT_WIDTH, MASCOT_WIDTH])
    expect(new Set(frames.map(f => f.join('|'))).size > 1).toBe(true)
    expect(mascotRows(MASCOT_PERIOD_MS, move)).toEqual(mascotRows(0, move))
  }
  // A jump leaves the ground: nothing in the bottom half-row.
  expect(/[▖▌▞▛▗▚▐▜▄▙▟█]/.test(mascotRows(300, 'jump')[2])).toBe(false)
  expect(mascotRows(0, 'jump')[2].trim() === '').toBe(false)
  // The art fills all three rows: head at the top, legs to the bottom.
  expect(/[▛▜█]/.test(mascotRows(0, 'think')[0])).toBe(true)
  expect(lowered(['█', ' ', ' '])).toEqual(['▄', '▀', ' '])
})

test('the idle mascot stays awake, then sleeps with a z drifting up', () => {
  expect(parseSettings('idle mascot = on\nsleep after = 5')).toEqual({ idleMascot: true, sleepAfter: 5 })
  const sleepMs = 180_000
  const awake = Array.from({ length: 80 }, (_, i) => idleRows(i * IDLE_TICK_MS, sleepMs))
  for (const f of awake) {
    expect(f.map(r => [...r].length)).toEqual([IDLE_WIDTH, IDLE_WIDTH, IDLE_WIDTH])
    expect(f.join('').toLowerCase().includes('z')).toBe(false)
  }
  // Awake it blinks and glances: more than one head.
  expect(new Set(awake.map(f => f[0])).size >= 3).toBe(true)
  const asleep = Array.from({ length: 16 }, (_, i) => idleRows(sleepMs + i * IDLE_TICK_MS, sleepMs))
  expect(new Set(asleep.map(f => f[0].slice(0, 9))).size).toBe(1)
  expect(asleep.some(f => f.join('').includes('z'))).toBe(true)
  expect(asleep.some(f => f.join('').includes('Z'))).toBe(true)
  for (const f of asleep) expect(f.map(r => [...r].length)).toEqual([IDLE_WIDTH, IDLE_WIDTH, IDLE_WIDTH])
})
test('side padding is 1 to 4', () => { expect(parseSettings('side padding = 1').padding).toBe(1); expect(parseSettings('side padding = 9').padding).toBe(undefined) })
test('bordered is a style, its border a darker shade of the fill', () => { expect(luminance(darkerOf('#00796B')) < luminance('#00796B')).toBe(true); expect(choiceOf('Border')).toBe('bordered'); expect(shapeName('bordered')).toBe('border'); expect(choiceOf('Step Border')).toBe('stepborder'); expect(shapeName('stepborder')).toBe('step border') })
test('top and bottom padding is 0 to 3', () => { expect(parseSettings('top and bottom padding = 1').paddingY).toBe(1); expect(parseSettings('top and bottom padding = 0').paddingY).toBe(0); expect(parseSettings('top and bottom padding = 0.5').paddingY).toBe(0.5); expect(parseSettings('top and bottom padding = 1.5').paddingY).toBe(1.5); expect(parseSettings('top and bottom padding = 7').paddingY).toBe(undefined) })

test('"mac" picks the Bubble Caps round, and reads back as mac', () => {
  expect(choiceOf('mac')).toBe('round')
  expect(choiceOf(' Mac ')).toBe('round')
  expect(shapeName('round')).toBe('mac')
  // "round" is still this copy's own curved style.
  expect(choiceOf('round')).toBe('rounded')
})

test('a border colour is read for each side; default keeps the darker shade', () => {
  expect(parseSettings('claude border = #ffd376\nmy border = white\n')).toEqual({ claudeBorder: '#FFD376', youBorder: '#FFFFFF' })
  expect(parseSettings('claude border = default\nmy border = \n')).toEqual({})
})

test('the looks are listed, and picking one rewrites the look line alone', () => {
  const file = ['# note', 'look = Spooky', 'style = pill', '', '[spooky]', 'my bubble = red', '', '[new years]', 'my bubble = gold'].join('\r\n')
  expect(lookNames(file)).toEqual(['spooky', 'new years'])
  expect(pickedLook(file)).toBe('spooky')
  const next = withLook(file, 'new years')
  expect(next).toBe(file.replace('look = Spooky', 'look = new years'))
  expect(pickedLook(next)).toBe('new years')
  expect(parseSettings(next).you).toBe('#B8860B')
  // With no look line, one is put first.
  expect(withLook('[a]\nmy bubble = red\n', 'a')).toBe('look = a\n\n[a]\nmy bubble = red\n')
  expect(pickedLook('look = gone\n[a]\n')).toBe(undefined)
})
