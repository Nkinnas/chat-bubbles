// The settings text file: bubbles-settings.txt in this plugin's own folder.
// Plain `name = value` lines a person edits by hand. Everything here is pure
// (no `$`), so it can be tested; register.tsx reads the file and applies it.

export const SETTINGS_FILE = 'bubbles-settings.txt'

export type FileSettings = {
  // Bubble colours as hex, already resolved from a name; absent = the
  // plugin's own colour.
  claude?: string
  you?: string
  // The same switches /bubbles has; absent = leave as /bubbles set them.
  style?: string
  tail?: boolean
  detail?: boolean
}

// Colour names the file accepts. A hex code (#5E35B1 or 5E35B1) works too.
export const COLOR_NAMES: Readonly<Record<string, string>> = {
  purple: '#5E35B1',
  violet: '#7B3FC4',
  lavender: '#8E6BD8',
  blue: '#0073EB',
  navy: '#1A3A8A',
  teal: '#00796B',
  green: '#1E8E3E',
  lime: '#5A9E1B',
  yellow: '#B58900',
  gold: '#B8860B',
  orange: '#C75B12',
  red: '#C62828',
  pink: '#C2185B',
  magenta: '#A61E8C',
  brown: '#6D4C41',
  black: '#1C1C1E',
}

// A colour value as hex, or undefined for "default", an empty value or
// anything not understood (the plugin's own colour is used then).
export function colorOf(value: string | undefined): string | undefined {
  if (value === undefined) return undefined
  const v = value.trim().toLowerCase()
  if (v === '' || v === 'default' || v === 'gray' || v === 'grey') return undefined
  const named = COLOR_NAMES[v]
  if (named !== undefined) return named
  const hex = /^#?([0-9a-f]{6})$/.exec(v)?.[1]
  if (hex !== undefined) return `#${hex.toUpperCase()}`
  const short = /^#?([0-9a-f]{3})$/.exec(v)?.[1]
  if (short !== undefined) return `#${[...short].map(c => c + c).join('').toUpperCase()}`

  return undefined
}

function onOff(value: string): boolean | undefined {
  const v = value.trim().toLowerCase()
  if (v === 'on' || v === 'yes' || v === 'true') return true
  if (v === 'off' || v === 'no' || v === 'false') return false

  return undefined
}

// Reads the file's text. A line is `name = value` (or `name: value`); blank
// lines and lines that start with # are skipped; unknown names are ignored.
export function parseSettings(text: string): FileSettings {
  const out: FileSettings = {}
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim()
    if (line === '' || line.startsWith('#')) continue
    const cut = line.search(/[=:]/)
    if (cut < 0) continue
    const name = line.slice(0, cut).trim().toLowerCase().replace(/[\s_-]+/g, ' ')
    const value = line.slice(cut + 1).trim()
    if (name === 'claude bubble' || name === 'claude' || name === 'claudes bubble' || name === "claude's bubble") {
      const c = colorOf(value)
      if (c !== undefined) out.claude = c
    } else if (name === 'my bubble' || name === 'me' || name === 'your bubble' || name === 'you') {
      const c = colorOf(value)
      if (c !== undefined) out.you = c
    } else if (name === 'style' || name === 'shape') {
      const v = value.toLowerCase()
      if (v !== '' && v !== 'default') out.style = v
    } else if (name === 'tail' || name === 'tails') {
      const b = onOff(value)
      if (b !== undefined) out.tail = b
    } else if (name === 'detail' || name === 'details') {
      const b = onOff(value)
      if (b !== undefined) out.detail = b
    }
  }

  return out
}

// ---- colour sums -----------------------------------------------------------

function channels(hex: string): [number, number, number] {
  const n = Number.parseInt(hex.slice(1), 16)

  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

function toHex(r: number, g: number, b: number): string {
  const part = (x: number) => Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, '0')

  return `#${part(r)}${part(g)}${part(b)}`.toUpperCase()
}

// `a` moved `share` of the way toward `b` (0 = a, 1 = b).
export function mix(a: string, b: string, share: number): string {
  const [ar, ag, ab] = channels(a)
  const [br, bg, bb] = channels(b)

  return toHex(ar + (br - ar) * share, ag + (bg - ag) * share, ab + (bb - ab) * share)
}

// Relative luminance, 0 (black) to 1 (white), as contrast ratios use it.
export function luminance(hex: string): number {
  const [r, g, b] = channels(hex).map(c => {
    const s = c / 255

    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  }) as [number, number, number]

  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

// The colour, darkened only as far as white text on it needs to stay
// readable (a 4.5 contrast ratio).
export function forWhiteText(hex: string): string {
  let c = hex
  for (let i = 0; i < 40 && luminance(c) > 0.18; i++) c = mix(c, '#000000', 0.08)

  return c
}

// The colour, lightened into a pastel that dark text stays readable on.
export function forDarkText(hex: string): string {
  let c = hex
  for (let i = 0; i < 40 && luminance(c) < 0.62; i++) c = mix(c, '#FFFFFF', 0.1)

  return c
}
