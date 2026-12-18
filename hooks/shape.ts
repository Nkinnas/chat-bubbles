// The glyph rows above and below a bubble's body.
//
// `pill`: `▗▄…▄▖` above and `▝▀…▀▘` below, both exactly as wide as the body:
//   half a cell of fill above and below, the corners cut. No tail.
// `tail`: the pill with a tail on the bottom row one cell past the body:
//   right of a sent bubble, left of a received one. The bottom row is then one
//   cell wider than the body.
// `block`: no edge rows. The body carries one filled blank line above and below
//   its text instead, so no seam between glyph rows can show.

// `round` is drawn with the Bubble Caps font's glyphs (register.tsx, cap.tsx);
// it has no rows here.
// `rounded` is this copy's own round style, the one a person picks as
// "round". It is drawn with curves VS Code's terminal draws by itself (no
// font): a one-row bubble is a pill with half-circle ends (U+E0B6, U+E0B4),
// a taller one has a quarter-circle at each corner (U+1FBEC to U+1FBEF).
// Another terminal may show boxes for those; `step` is the same idea in
// plain quadrant blocks, which every terminal has. The older `round` (Bubble
// Caps) is picked as "mac".
// `bordered` is a filled bubble with a slightly darker border of one
// thickness all the way round (drawn in register's `bubble`).
// `stepborder` ("step border") is that border on the `step` shape.
export type Shape = 'pill' | 'tail' | 'block' | 'round' | 'rounded' | 'step' | 'bordered' | 'stepborder'
export type Side = 'sent' | 'received'
export type Edges = {
  top: string
  bottom: string
  tailAt: 'left' | 'right' | 'none'
}

export const SHAPES: readonly Shape[] = ['pill', 'tail', 'block', 'round', 'rounded', 'step', 'bordered', 'stepborder']

export function isShape(value: unknown): value is Shape {
  return typeof value === 'string' && (SHAPES as readonly string[]).includes(value)
}

// The style words a person can type, in /bubbles and in the settings file.
// "round" means this copy's `rounded`. "mac" is the original Bubble Caps
// `round`: it needs the Bubble Caps font and the full-screen view, and it was
// taken out once because it drew badly in VS Code on Windows. Off full screen
// a saved `round` draws `block`.
export const CHOICES: readonly string[] = ['block', 'pill', 'tail', 'round', 'step', 'border', 'step border', 'mac']

// The shape a typed word picks, or undefined when it is not a style.
export function choiceOf(word: unknown): Shape | undefined {
  if (typeof word !== 'string') return undefined
  const w = word.trim().toLowerCase()
  if (w === 'round' || w === 'rounded') return 'rounded'
  if (w === 'mac') return 'round'
  if (w === 'block' || w === 'pill' || w === 'tail' || w === 'step') return w
  // The style word is "border"; the shape is kept as `bordered`.
  if (w === 'border' || w === 'bordered') return 'bordered'
  if (/^step[\s_-]*border(ed)?$/.test(w) || /^border(ed)?[\s_-]*step$/.test(w)) return 'stepborder'

  return undefined
}

// A shape's name as a person reads it.
export function shapeName(shape: Shape): string {
  return shape === 'rounded'
    ? 'round'
    : shape === 'round'
      ? 'mac'
      : shape === 'bordered'
        ? 'border'
        : shape === 'stepborder'
          ? 'step border'
          : shape
}

// The `rounded` style's pieces, all drawn by VS Code's terminal itself.
// A pill's half-circle ends, and the small fin beside one as its tail:
export const PILL_LEFT = '\uE0B6'
export const PILL_RIGHT = '\uE0B4'
export const PILL_TAIL_RIGHT = '\u{1FB3D}' // from low on the pill out to the bottom right
export const PILL_TAIL_LEFT = '\u{1FB48}'

// `hasTail` is read by `rounded` alone: its tail is a switch, not a style.
export function bubbleEdges(shape: Shape, width: number, side: Side, hasTail = false): Edges {
  const w = Math.max(2, Math.floor(width))
  const top = `▗${'▄'.repeat(w - 2)}▖`
  const middle = '▀'.repeat(w - 2)

  // Too narrow for its border, a `bordered` bubble draws these plain rows.
  if (shape === 'pill' || shape === 'bordered' || shape === 'stepborder') {
    return { top, bottom: `▝${middle}▘`, tailAt: 'none' }
  }

  if (shape === 'tail') {
    return side === 'sent'
      ? { top, bottom: `▝${middle}▀▘`, tailAt: 'right' }
      : { top, bottom: `▝▀${middle}▘`, tailAt: 'left' }
  }

  if (shape === 'rounded') {
    // A rectangle with its four corners cut round, and nothing else: no
    // tail, no pill ends. Each corner is one whole cell (so the sides run
    // straight into it, with no step) sloping over two thirds of a row; the
    // rows between are five eighths tall, a pixel off at most.
    return {
      top: `\u{1FB4A}${'▅'.repeat(w - 2)}\u{1FB3F}`,
      bottom: `\u{1FB65}${'\u{1FB84}'.repeat(w - 2)}\u{1FB5A}`,
      tailAt: 'none',
    }
  }

  if (shape === 'step') {
    // Each corner steps in over two cells: a quarter cell, then three
    // quarters, then the full row.
    //   ▗▟████▙▖
    //   ▝▜████▛▘
    if (w < 4) return { top: '▄'.repeat(w), bottom: '▀'.repeat(w), tailAt: 'none' }
    const full = '█'.repeat(w - 4)

    return { top: `▗▟${full}▙▖`, bottom: `▝▜${full}▛▘`, tailAt: 'none' }
  }

  return { top: '', bottom: '', tailAt: 'none' }
}
