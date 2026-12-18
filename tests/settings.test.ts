import { expect, test } from 'claude-code/testing'

import { colorOf, forDarkText, forWhiteText, luminance, mix, parseSettings } from '../hooks/settings'

// The settings text file: bubbles-settings.txt.

test('a file sets colours and switches; notes and unknown lines are skipped', () => {
  const got = parseSettings(
    ['# a note', '', 'claude bubble = purple', 'My Bubble: #1e8e3e', 'style = Round', 'tail = off', 'detail = on', 'nonsense = 4', 'no equals sign'].join('\r\n'),
  )
  expect(got).toEqual({ claude: '#5E35B1', you: '#1E8E3E', style: 'round', tail: false, detail: true })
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
