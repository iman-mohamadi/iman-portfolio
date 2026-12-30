// Skills, one group at a time on a screen that holds still. Scrolling only chooses the group;
// the change itself is timed by the stylesheet, so it is as smooth however the page is scrolled.
// The dot is the group name's full stop, and glides from one name to the next.
import { gsap } from './index.js'

const clamp = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v))

export default function mount(section) {
  const stage = section.querySelector('.stage')
  const actor = section.querySelector('.actor')
  const rows = [...section.querySelectorAll('.row')]
  // Each word's place in the queue.
  const words = rows.flatMap((row) => [...row.querySelectorAll('.items li')].map((el, i) => (el.style.setProperty('--i', i), el)))
  let shown = -1
  let place = ''

  // How far through the scene the page is, counted in groups.
  const where = () => {
    const box = section.getBoundingClientRect()
    return { box, t: clamp(-box.top / (box.height - stage.offsetHeight)) * rows.length }
  }

  function render() {
    const { box, t } = where()
    if (box.bottom < 0 || box.top > window.innerHeight) return
    let next = Math.min(rows.length - 1, Math.floor(t))
    // A little give at the joins, so resting on one never flickers between two groups.
    if (shown >= 0 && Math.abs(t - shown - 0.5) < 0.56) next = shown
    // Nothing comes in until the screen is mostly there.
    if (box.top > window.innerHeight * 0.45) next = -1
    if (next !== shown) {
      shown = next
      rows.forEach((row, i) => row.classList.toggle('is-on', i === next))
    }
    const row = rows[Math.max(0, shown)]
    const title = row.querySelector('h3')
    // Measured without the words' own rise, which offsets ignore.
    const x = row.offsetLeft + title.offsetLeft + title.offsetWidth + 8
    const y = row.offsetTop + title.offsetTop + title.offsetHeight * 0.76 - actor.offsetWidth / 2
    const to = `translate(${x}px, ${y}px)`
    if (to !== place) actor.style.transform = place = to
  }

  // A word or project reached from the keyboard brings its own group with it.
  const focus = (event) => {
    if (!event.target.matches(':focus-visible')) return
    const i = rows.findIndex((row) => row.contains(event.target))
    const { box, t } = where()
    const inside = box.top <= 0 && box.bottom >= window.innerHeight
    if (i < 0 ? inside : inside && Math.floor(t) === i) return
    window.scrollTo({ top: box.top + window.scrollY + ((Math.max(0, i) + 0.5) / rows.length) * (box.height - stage.offsetHeight), behavior: 'instant' })
    render()
  }

  // Settles the starting styles first, then lets changes move.
  void stage.offsetWidth
  section.classList.add('is-ready')
  section.addEventListener('focusin', focus)
  gsap.ticker.add(render)
  render()

  return () => {
    gsap.ticker.remove(render)
    section.classList.remove('is-ready')
    section.removeEventListener('focusin', focus)
    actor.style.transform = ''
    for (const row of rows) row.classList.remove('is-on')
    for (const el of words) el.style.removeProperty('--i')
  }
}
