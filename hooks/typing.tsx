import type { ClientModule } from 'claude-code'

// The typing bubble's three dots, pulsing in a smooth wave the way iMessage's
// do. Each dot brightens and dims on a cosine curve; the peaks pass dot 0, 1
// and 2 at 0, 300 and 600 ms of every 1200 ms, then all three rest dim for the
// last stretch. Painted every TICK_MS, so the brightness moves in small steps,
// not jumps. On the 300 ms marks the colours are exact: the dot at its peak is
// `bright`, the others `dim`.
//
// `fill` is the bubble's fill, painted behind the dots so the region matches
// the body around it. `dot` is the glyph (`•`, or the Bubble Caps dot in the
// `round` style, which a terminal's minimum-contrast rule leaves alone, so the
// in-between shades show). Each dot starts its own colour run, its space after
// it: a run must never start with a space (the terminal's contrast rule judges
// a run by its first cell).
// `bounce: false` (the settings file) keeps the dots still, as the bullet.
// `mascot` (a colour) draws the Claude mascot moving in place of the dots.
// `move` is what the mascot is doing (mascotRows); absent, it waves.
export type MascotMove = 'think' | 'type' | 'look' | 'run' | 'dance' | 'jump'
// Every move; the typing bubble shows one picked at random for each turn.
export const MASCOT_MOVES: readonly MascotMove[] = ['think', 'type', 'look', 'run', 'dance', 'jump']
export type TypingProps = {
  dim: string
  bright: string
  fill: string
  dot?: string
  bounce?: boolean
  mascot?: string
  move?: MascotMove
  // The Claude logo (its spark) in this colour, moving in one of LOGO_KINDS
  // ways; `kind` says which (register picks one at random for each turn).
  logo?: string
  kind?: number
  // The idle mascot above the prompt: awake, then asleep `idleSleepMs` after
  // it was mounted. Drawn in `mascot`'s colour with no bubble behind it.
  idleSleepMs?: number
}

// ---- the Claude logo ----------------------------------------------------------
// The spark, from a dot up to its fullest and back. Five cells wide, one row.
export const SPARKS = ['·', '✢', '✳', '✶', '✻', '✽']
export const LOGO_KINDS = 5
export const LOGO_STEP_MS = 150
const BREATH = [0, 1, 2, 3, 4, 5, 5, 4, 3, 2, 1, 0] // indexes into SPARKS

// The five cells `ms` into the cycle:
//   0 bloom    one spark in the middle grows and shrinks
//   1 wave     three sparks grow one after another
//   2 travel   a full spark crosses from left to right, a dot behind it
//   3 twinkle  three sparks light up in turn
//   4 burst    grows from the middle outward, then folds back in
export function logoFrame(ms: number, kind = 0): string {
  const step = Math.floor(Math.max(0, ms) / LOGO_STEP_MS)
  const spark = (i: number) => SPARKS[BREATH[((i % BREATH.length) + BREATH.length) % BREATH.length] ?? 0] ?? '·'
  const k = ((kind % LOGO_KINDS) + LOGO_KINDS) % LOGO_KINDS

  if (k === 1) return `${spark(step)} ${spark(step - 2)} ${spark(step - 4)}`
  if (k === 2) {
    const at = step % 6 // 5 cells, then one step off the edge
    const cells = [' ', ' ', ' ', ' ', ' ']
    if (at < 5) cells[at] = step % 2 === 0 ? '✻' : '✽'
    if (at >= 1 && at <= 5) cells[at - 1] = '·'

    return cells.join('')
  }
  if (k === 3) {
    const lit = Math.floor(step / 2) % 3

    return [0, 1, 2].map(i => (i === lit ? (step % 2 === 0 ? '✻' : '✽') : '·')).join(' ')
  }
  if (k === 4) {
    const size = BREATH[step % BREATH.length] ?? 0
    const mid = SPARKS[size] ?? '·'
    const near = size >= 3 ? (SPARKS[size - 2] ?? '·') : ' '
    const far = size >= 5 ? '·' : ' '

    return `${far}${near}${mid}${near}${far}`
  }

  return `  ${spark(step)}  `
}

// ---- the mascot --------------------------------------------------------------
// Claude Code's own little creature, three rows of block characters, nine
// cells wide. It blinks once every MASCOT_PERIOD_MS, and moves by what Claude
// is doing:
//   think  waves both arms and shuffles its feet (a step every MASCOT_STEP_MS)
//   type   taps one hand, then the other, twice as fast, feet still
//   look   its eyes go left, centre, right, centre; arms down, feet still
//   run    runs on the spot: feet twice as fast, arms pumping in turn
//   dance  sways: eyes and one arm to the left, then to the right
//   jump   crouches, leaves the ground with both arms up, lands
export const MASCOT_WIDTH = 9
export const MASCOT_STEP_MS = 300
export const MASCOT_PERIOD_MS = 3600 // a whole number of 4-step waves
const BLINK_FROM_MS = 3300
const BLINK_MS = 180

const HEAD_OPEN = ' ▐▛███▜▌ '
const HEAD_SHUT = ' ▐█████▌ '
const ARMS_UP = '▝▜█████▛▘'
const ARMS_DOWN = '▗▜█████▛▖'
// Full-height legs, so the art fills all three rows and sits centred (with
// half-height feet it sat high; lowered by half a row it sat low).
const FEET_APART = '  ▘▘ ▝▝  '
const FEET_CLOSE = '  ▝▝ ▘▘  '
// One arm up, the other down.
const ARMS_LEFT_UP = '▝▜█████▛▖'
const ARMS_RIGHT_UP = '▗▜█████▛▘'
// The eyes half a cell to the left and to the right.
export const HEAD_LEFT = ' ▐▜██▛█▌ '
export const HEAD_RIGHT = ' ▐█▜██▛▌ '
export const HEAD_AHEAD = HEAD_OPEN
const LOOK_MS = 450

// The mascot's three rows `ms` into its cycle.
// ---- the idle mascot ------------------------------------------------------------
// Awake it stands still, blinks, and now and then glances to each side.
// Asleep its eyes stay shut and a "z" drifts up beside it. Thirteen cells
// wide: the mascot and four for the z's.
export const IDLE_WIDTH = MASCOT_WIDTH + 4
export const IDLE_TICK_MS = 250
const GLANCE_EVERY_MS = 9000
const Z_STEP_MS = 750

export function idleRows(ms: number, sleepMs: number): [string, string, string] {
  const pad = (row: string, tail = '') => row + tail.padEnd(4, ' ')
  if (ms >= sleepMs) {
    const phase = Math.floor((ms - sleepMs) / Z_STEP_MS) % 4

    const art = [HEAD_SHUT, ARMS_DOWN, FEET_APART] as const

    return [pad(art[0], phase >= 2 ? '  Z' : ''), pad(art[1], phase === 1 || phase === 2 ? ' z' : ''), pad(art[2])]
  }
  const at = ms % GLANCE_EVERY_MS
  const blinkAt = ms % MASCOT_PERIOD_MS
  const head =
    blinkAt >= BLINK_FROM_MS && blinkAt < BLINK_FROM_MS + IDLE_TICK_MS
      ? HEAD_SHUT
      : at >= 6000 && at < 6750
        ? HEAD_LEFT
        : at >= 7250 && at < 8000
          ? HEAD_RIGHT
          : HEAD_OPEN

  const art = [head, ARMS_DOWN, FEET_APART] as const

  return [pad(art[0]), pad(art[1]), pad(art[2])]
}

// Moves art down by half a row: each cell takes the lower half of the cell
// above and the upper half of its own. `centred` uses its last row.
const QUADS = ' ▘▝▀▖▌▞▛▗▚▐▜▄▙▟█' // index = UL 1 + UR 2 + LL 4 + LR 8
export function lowered(rows: readonly string[]): [string, string, string] {
  const mask = (row: string | undefined, i: number) => Math.max(0, QUADS.indexOf([...(row ?? '')][i] ?? ' '))
  const out = rows.map((row, r) =>
    [...row].map((_, i) => QUADS[(mask(rows[r - 1], i) >> 2) | ((mask(row, i) & 3) << 2)] ?? ' ').join(''),
  )

  return [out[0] ?? '', out[1] ?? '', out[2] ?? '']
}

// The art as drawn is five half-rows tall, an odd number, so in three rows
// it can only sit half a row high or half a row low. `centred` makes it six:
// the body runs half a row further down and the feet move to the bottom half
// of the last row. The head, arms and feet themselves are unchanged.
export function centred(rows: readonly string[]): [string, string, string] {
  return [rows[0] ?? '', rows[1] ?? '', lowered(rows)[2]]
}

export function mascotRows(ms: number, move: MascotMove = 'think'): [string, string, string] {
  return drawnRows(ms, move)
}

function drawnRows(ms: number, move: MascotMove): [string, string, string] {
  const at = ((ms % MASCOT_PERIOD_MS) + MASCOT_PERIOD_MS) % MASCOT_PERIOD_MS
  const isBlink = at >= BLINK_FROM_MS && at < BLINK_FROM_MS + BLINK_MS
  const head = isBlink ? HEAD_SHUT : HEAD_OPEN
  const fast = Math.floor(at / (MASCOT_STEP_MS / 2)) % 2 === 0

  if (move === 'type') return [head, fast ? ARMS_LEFT_UP : ARMS_RIGHT_UP, FEET_APART]
  if (move === 'run') return [head, fast ? ARMS_LEFT_UP : ARMS_RIGHT_UP, fast ? FEET_APART : FEET_CLOSE]
  if (move === 'dance') {
    const isLeft = Math.floor(at / MASCOT_STEP_MS) % 2 === 0
    const eyes = isLeft ? HEAD_LEFT : HEAD_RIGHT

    return [isBlink ? HEAD_SHUT : eyes, isLeft ? ARMS_LEFT_UP : ARMS_RIGHT_UP, isLeft ? FEET_APART : FEET_CLOSE]
  }
  if (move === 'jump') {
    const phase = Math.floor(at / MASCOT_STEP_MS) % 4
    if (phase === 1 || phase === 2) return [head, ARMS_UP, ' '.repeat(MASCOT_WIDTH)]

    return [head, ARMS_DOWN, phase === 0 ? FEET_APART : FEET_CLOSE]
  }
  if (move === 'look') {
    const eyes = [HEAD_LEFT, HEAD_OPEN, HEAD_RIGHT, HEAD_OPEN][Math.floor(at / LOOK_MS) % 4] ?? HEAD_OPEN

    return [isBlink ? HEAD_SHUT : eyes, ARMS_DOWN, FEET_APART]
  }
  const isUp = Math.floor(at / MASCOT_STEP_MS) % 2 === 0

  return [head, isUp ? ARMS_UP : ARMS_DOWN, isUp ? FEET_APART : FEET_CLOSE]
}

// This copy's dots also bounce: a dot hops up as it brightens and drops back
// as it dims. Three heights of the same small dot, each a character every
// font has: on the line, mid-height, and raised. Not used when `dot` is given.
export const HOPS = ['.', '\u00B7', '\u02D9'] as const

// Which height dot `i` is at, `ms` into the cycle: 0 resting, 2 at its peak.
export function hop(i: number, ms: number): 0 | 1 | 2 {
  const g = glow(i, ms)

  return g >= 2 / 3 ? 2 : g >= 1 / 3 ? 1 : 0
}

export const STEP_MS = 300 // from one dot's peak to the next
export const TICK_MS = 30
const PERIOD_MS = 4 * STEP_MS

function mix(a: string, b: string, t: number): string {
  const hex = /^#[0-9a-fA-F]{6}$/
  if (!hex.test(a) || !hex.test(b)) return t < 0.5 ? a : b
  const part = (h: string, i: number) => parseInt(h.slice(1 + 2 * i, 3 + 2 * i), 16)
  const out = [0, 1, 2].map(i => Math.round(part(a, i) + (part(b, i) - part(a, i)) * t))

  return `#${out.map(v => v.toString(16).padStart(2, '0')).join('')}`.toUpperCase()
}

// How lit dot `i` is at `ms` into the cycle: 1 at its peak, easing to 0 one
// step either side of it.
export function glow(i: number, ms: number): number {
  const peak = i * STEP_MS
  const raw = Math.abs((((ms - peak) % PERIOD_MS) + PERIOD_MS) % PERIOD_MS)
  const d = Math.min(raw, PERIOD_MS - raw)
  if (d >= STEP_MS) return 0

  return (Math.cos((Math.PI * d) / STEP_MS) + 1) / 2
}

// State: ms into the cycle.
const Typing: ClientModule<TypingProps, number> = (props, surface) => {
  if (props.idleSleepMs !== undefined) {
    if (surface.state === undefined) {
      let since = 0
      surface.setState(since)
      // Counts up from the mount; a day is far enough.
      surface.every(IDLE_TICK_MS, () => {
        since = Math.min(since + IDLE_TICK_MS, 86_400_000)
        surface.setState(since)
      })
    }
    const rows = idleRows(surface.state ?? 0, props.idleSleepMs)
    const { Box, Text } = surface.elements

    return (
      <Box flexDirection="column">
        <Text color={props.mascot} wrap="clip">{rows[0]}</Text>
        <Text color={props.mascot} wrap="clip">{rows[1]}</Text>
        <Text color={props.mascot} wrap="clip">{rows[2]}</Text>
      </Box>
    )
  }
  if (surface.state === undefined) {
    let ms = 0
    surface.setState(ms)
    // The mascot's cycle is longer (it holds a blink); the dots' is PERIOD_MS.
    // 3600 is also a whole number of every logo animation's steps.
    const period = props.mascot === undefined && props.logo === undefined ? PERIOD_MS : MASCOT_PERIOD_MS
    surface.every(TICK_MS, () => {
      ms = (ms + TICK_MS) % period
      surface.setState(ms)
    })
  }

  const ms = surface.state ?? 0
  const glyph = (i: number) => props.dot ?? (props.bounce === false ? '•' : HOPS[hop(i, ms)])
  const { Box, Text } = surface.elements
  if (props.logo !== undefined) {
    return (
      <Text color={props.logo} backgroundColor={props.fill} bold wrap="clip">
        {logoFrame(ms, props.kind)}
      </Text>
    )
  }
  if (props.mascot !== undefined) {
    const rows = mascotRows(ms, props.move)

    return (
      <Box flexDirection="column">
        <Text color={props.mascot} backgroundColor={props.fill} wrap="clip">{rows[0]}</Text>
        <Text color={props.mascot} backgroundColor={props.fill} wrap="clip">{rows[1]}</Text>
        <Text color={props.mascot} backgroundColor={props.fill} wrap="clip">{rows[2]}</Text>
      </Box>
    )
  }
  const shade = (i: number) => {
    const g = glow(i, ms)
    if (g >= 1) return props.bright
    if (g <= 0) return props.dim

    return mix(props.dim, props.bright, g)
  }
  const run = (i: number) => (
    <Text color={shade(i)} backgroundColor={props.fill} bold={props.bounce !== false}>
      {i < 2 ? `${glyph(i)} ` : glyph(i)}
    </Text>
  )

  return (
    <Box flexDirection="row">
      {run(0)}
      {run(1)}
      {run(2)}
    </Box>
  )
}

export default Typing
