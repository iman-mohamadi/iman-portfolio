// Where the screen is something other than paper: the dot and the header both need to know.
const FIELDS = {
  ink: '.on-dark, .is-inverted',
  accent: '.contact:not(.is-motion), .contact.is-flooded, .is-covered',
  field: '.on-light',
}

export function areas(tone) {
  return [...document.querySelectorAll(FIELDS[tone])].map((element) => {
    const { left, right, top, bottom } = element.getBoundingClientRect()
    // A scene turning to night is only ink below its rising edge.
    const rise = parseFloat(element.style.getPropertyValue('--ink-top')) || 0
    const side = ((parseFloat(element.style.getPropertyValue('--ink-side')) || 0) / 100) * (right - left)
    return { left: left + side, right: right - side, top: top + rise, bottom }
  })
}

export const inside = (list, x, y) => list.some((a) => x > a.left && x < a.right && y > a.top && y < a.bottom)

export const toneAt = (x, y) => Object.keys(FIELDS).find((tone) => inside(areas(tone), x, y)) ?? 'paper'
