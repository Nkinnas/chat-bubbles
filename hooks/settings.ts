// The settings text file: bubbles-settings.txt in this plugin's own folder.
// Plain `name = value` lines a person edits by hand. Everything here is pure
// (no `$`), so it can be tested; register.tsx reads the file and applies it.

export const SETTINGS_FILE = 'bubbles-settings.txt'
// A saved look's name as it is compared: letters, numbers and dashes, at
// most 30. "Pink Teal" and "pink_teal" are both pink-teal; nothing usable
// is undefined.
export function lookName(words: readonly string[]): string | undefined {
  const name = words.join('-').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 30)

  return name === '' ? undefined : name
}

export type FileSettings = {
  // Bubble colours as hex, already resolved from a name; absent = the
  // plugin's own colour.
  claude?: string
  you?: string
  // The border round a `border` or `step border` bubble, as hex; absent = a
  // darker shade of the bubble's own colour.
  claudeBorder?: string
  youBorder?: string
  // The same switches /bubbles has; absent = leave as /bubbles set them.
  style?: string
  tail?: boolean
  detail?: boolean
  // The person's own words: their colour (hex) and style. Claude's words are
  // drawn by the engine's Markdown, which only takes "dim".
  youText?: string
  youBold?: boolean
  youItalic?: boolean
  youUnderline?: boolean
  claudeDim?: boolean
  // How wide a bubble may get: a share of the window (0.3 to 1) and a most
  // number of text columns (20 to 200).
  width?: number
  maxText?: number
  // Empty rows inside a bubble above and below the text (0 to 3 in halves;
  // absent = 0).
  paddingY?: number
  // Empty columns inside a bubble on each side of the text (1 to 4; absent = 2).
  padding?: number
  // What the typing bubble shows while Claude works: the Claude mascot
  // moving, dots that hop, or still dots. Absent = hopping dots.
  typing?: 'mascot' | 'logo' | 'bounce' | 'dots'
  // The mascot's colour (hex); absent = Claude's orange.
  mascot?: string
  // A line under the prompt with the mascot's face and what Claude is doing.
  status?: boolean
  // The mascot sits above the prompt while it is the person's turn, and
  // falls asleep after `sleepAfter` minutes (1 to 120; absent = 3).
  idleMascot?: boolean
  sleepAfter?: number
}

// A whole number inside `min`..`max` from text like "75" or "75%".
function numberOf(value: string, min: number, max: number): number | undefined {
  const n = Number.parseInt(value.replace('%', '').trim(), 10)

  return Number.isFinite(n) && n >= min && n <= max ? n : undefined
}

// Colour names the file accepts. A hex code (#5E35B1 or 5E35B1) works too.
export const COLOR_NAMES: Readonly<Record<string, string>> = {
  purple: '#4A148C',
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
// Saved looks live in the same file: a line `[name]` starts one, and the
// lines under it belong to it. `look = name` picks the one in use; its lines
// win over the lines above the first `[name]`, which always apply.
export function parseSettings(text: string): FileSettings {
  const base: FileSettings = {}
  const looks: Record<string, FileSettings> = {}
  let picked: string | undefined
  let out = base
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim()
    if (line === '' || line.startsWith('#')) continue
    const head = /^\[(.*)\]$/.exec(line)
    if (head !== null) {
      const key = lookName([head[1] ?? '']) ?? ''
      out = looks[key] ??= {}
      continue
    }
    const cut = line.search(/[=:]/)
    if (cut < 0) continue
    const name = line.slice(0, cut).trim().toLowerCase().replace(/[\s_-]+/g, ' ')
    const value = line.slice(cut + 1).trim()
    if (name === 'look' || name === 'use look' || name === 'saved look') {
      picked = lookName([value])
      continue
    }
    if (name === 'claude bubble' || name === 'claude' || name === 'claudes bubble' || name === "claude's bubble") {
      const c = colorOf(value)
      if (c !== undefined) out.claude = c
    } else if (name === 'my bubble' || name === 'me' || name === 'your bubble' || name === 'you') {
      const c = colorOf(value)
      if (c !== undefined) out.you = c
    } else if (name === 'claude border' || name === 'claude border colour' || name === 'claude border color') {
      const c = value.trim().toLowerCase() === 'white' ? '#FFFFFF' : colorOf(value)
      if (c !== undefined) out.claudeBorder = c
    } else if (name === 'my border' || name === 'my border colour' || name === 'my border color') {
      const c = value.trim().toLowerCase() === 'white' ? '#FFFFFF' : colorOf(value)
      if (c !== undefined) out.youBorder = c
    } else if (name === 'style' || name === 'shape') {
      const v = value.toLowerCase()
      if (v !== '' && v !== 'default') out.style = v
    } else if (name === 'tail' || name === 'tails') {
      const b = onOff(value)
      if (b !== undefined) out.tail = b
    } else if (name === 'detail' || name === 'details') {
      const b = onOff(value)
      if (b !== undefined) out.detail = b
    } else if (name === 'my text' || name === 'my text colour' || name === 'my text color') {
      const c = value.trim().toLowerCase() === 'white' ? '#FFFFFF' : colorOf(value)
      if (c !== undefined) out.youText = c
    } else if (name === 'my text bold' || name === 'bold') {
      const b = onOff(value)
      if (b !== undefined) out.youBold = b
    } else if (name === 'bubble width' || name === 'width') {
      const n = numberOf(value, 30, 100)
      if (n !== undefined) out.width = n / 100
    } else if (name === 'top and bottom padding' || name === 'top bottom padding' || name === 'vertical padding') {
      // Halves count: 0.5, 1.5... (anything else is rounded to the nearest half).
      const n = Math.round(Number.parseFloat(value.replace(',', '.')) * 2) / 2
      if (Number.isFinite(n) && n >= 0 && n <= 3) out.paddingY = n
    } else if (name === 'side padding' || name === 'padding') {
      const n = numberOf(value, 1, 4)
      if (n !== undefined) out.padding = n
    } else if (name === 'max text width' || name === 'max width') {
      const n = numberOf(value, 20, 200)
      if (n !== undefined) out.maxText = n
    } else if (name === 'typing' || name === 'typing animation' || name === 'loading') {
      const v = value.trim().toLowerCase()
      if (v === 'mascot' || v === 'claude') out.typing = 'mascot'
      else if (v === 'logo' || v === 'spark' || v === 'claude logo') out.typing = 'logo'
      else if (v === 'bounce' || v === 'bouncing dots') out.typing = 'bounce'
      else if (v === 'dots' || v === 'still') out.typing = 'dots'
    } else if (name === 'idle mascot' || name === 'idle') {
      const b = onOff(value)
      if (b !== undefined) out.idleMascot = b
    } else if (name === 'sleep after' || name === 'sleep after minutes') {
      const n = numberOf(value, 1, 120)
      if (n !== undefined) out.sleepAfter = n
    } else if (name === 'status line' || name === 'status') {
      const b = onOff(value)
      if (b !== undefined) out.status = b
    } else if (name === 'mascot colour' || name === 'mascot color' || name === 'mascot') {
      const c = value.trim().toLowerCase() === 'white' ? '#FFFFFF' : colorOf(value)
      if (c !== undefined) out.mascot = c
    }
  }

  return { ...base, ...(picked === undefined ? {} : looks[picked]) }
}

// The saved looks' names as the file writes them, in order.
export function lookNames(text: string): string[] {
  const names: string[] = []
  for (const raw of text.split(/\r?\n/)) {
    const head = /^\[(.*)\]$/.exec(raw.trim())?.[1]?.trim()
    if (head !== undefined && lookName([head]) !== undefined && !names.includes(head)) names.push(head)
  }

  return names
}

const LOOK_LINE = /^\s*(look|use[\s_-]+look|saved[\s_-]+look)\s*[=:]/i

// The look the file picks, as the file writes its name; undefined for none
// or one the file does not hold.
export function pickedLook(text: string): string | undefined {
  let picked: string | undefined
  for (const raw of text.split(/\r?\n/)) {
    if (LOOK_LINE.test(raw)) picked = lookName([raw.slice(raw.search(/[=:]/) + 1)])
  }

  return picked === undefined ? undefined : lookNames(text).find(name => lookName([name]) === picked)
}

// The file's text with `look = name` as its one look line: the first such
// line is rewritten and any later one dropped; with none, it is put first.
export function withLook(text: string, name: string): string {
  const nl = text.includes('\r\n') ? '\r\n' : '\n'
  const line = `look = ${name}`
  let isSet = false
  const lines: string[] = []
  for (const raw of text.split(/\r?\n/)) {
    if (!LOOK_LINE.test(raw)) lines.push(raw)
    else if (!isSet) {
      lines.push(line)
      isSet = true
    }
  }

  return isSet ? lines.join(nl) : [line, '', ...lines].join(nl)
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
// The darker shade of a fill for the border round a `bordered` bubble.
export const BORDER_DARKEN = 0.3
export function darkerOf(fill: string): string {
  return mix(fill, '#000000', BORDER_DARKEN)
}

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
