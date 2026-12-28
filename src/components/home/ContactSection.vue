<script setup>
import TossButton from '../ui/TossButton.vue'
import { useLive } from '../ui/useLive.js'
// Storyboard row 11: the dot grows until the page is orange, turns ink, falls, bounces once
// and lands on the i of "Say hi". Scrolling back runs it backwards.
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import DottedName from '../ui/DottedName.vue'
import { contact, profile, ui } from '../../content/site.js'
import { useDotStation } from '../../dot/useDotStation.js'
import { duration, ease, gsap, ScrollTrigger } from '../../motion/index.js'
import { useMotion } from '../../motion/useMotion.js'

const BASE = 100 // the ball's own size; it is scaled to the seed and to the i

const live = useLive()
const section = ref(null)
const flood = ref(null)
const seed = ref(null)
const ball = ref(null)
const name = ref(null)
const email = ref(null)

const moving = ref(false)
const copied = ref(false)

// Everything the timeline changes: flood size, ink, the way to the i, the bounce and the squash.
const at = { flood: 0, ink: 0, x: 0, y: 0, lift: 0, squash: 0 }
let timeline = null
let resizes = null
let copyTimer = null

const centre = (el, box) => {
  const r = el.getBoundingClientRect()
  return { x: r.left + r.width / 2 - box.left, y: r.top + r.height / 2 - box.top, size: r.width }
}

function render() {
  if (!moving.value) return
  const box = section.value.getBoundingClientRect()
  const from = centre(seed.value, box)
  const to = centre(name.value.element(), box)

  const height = flood.value.offsetHeight
  const reach = Math.hypot(Math.max(from.x, box.width - from.x), Math.max(from.y, height - from.y))
  flood.value.style.visibility = at.flood > 0 ? 'visible' : 'hidden'
  flood.value.style.clipPath = `circle(${at.flood * reach}px at ${from.x}px ${from.y}px)`

  const size = from.size + (to.size - from.size) * at.x
  const sx = 1 + at.squash * 0.3
  const sy = 1 - at.squash * 0.25
  const x = from.x + (to.x - from.x) * at.x
  // Squashed, it stays standing on the same line.
  const y = from.y + (to.y - from.y) * at.y - at.lift * to.size + (size * (1 - sy)) / 2
  ball.value.style.transform = `translate(${x - BASE / 2}px, ${y - BASE / 2}px) scale(${(size / BASE) * sx}, ${(size / BASE) * sy})`
  ball.value.firstElementChild.style.opacity = at.ink
  section.value.classList.toggle('is-flooded', at.flood > 0.9)
}

function build() {
  const fall = 0.75
  return gsap
    .timeline({ paused: true, onUpdate: render })
    .to(at, { flood: 1, duration: duration.scene, ease: ease.scene }, 0)
    .to(at, { ink: 1, duration: duration.quick, ease: ease.quick }, 0.45)
    .to(at, { x: 1, duration: 0.55, ease: 'none' }, fall)
    .to(at, { y: 1, duration: 0.55, ease: 'power2.in' }, fall)
    .to(at, { squash: 1, duration: 0.07, ease: ease.quick }, fall + 0.55)
    .to(at, { squash: 0, duration: 0.1 }, fall + 0.62)
    .to(at, { lift: 1.8, duration: 0.2, ease: 'power2.out' }, fall + 0.62)
    .to(at, { lift: 0, duration: 0.2, ease: 'power2.in' }, fall + 0.82)
    .to(at, { squash: 0.45, duration: 0.06, ease: ease.quick }, fall + 1.02)
    .to(at, { squash: 0, duration: 0.14 }, fall + 1.08)
}

const landed = () => timeline?.progress() === 1

useDotStation({
  id: 'contact',
  el: ball,
  order: 11,
  // Early enough that the dot is waiting before the flood starts, and has time to take it back.
  arrive: () => (moving.value ? section.value.getBoundingClientRect().top + window.scrollY - window.innerHeight * 0.75 : null),
  // Scrolled well away: the orange goes at once, however far it had got.
  onLeave: () => {
    timeline?.pause(0)
    render()
  },
  grab: landed, // it can be thrown once it is home on the i
  ink: () => at.ink > 0.5,
})

async function copy() {
  try {
    await navigator.clipboard.writeText(profile.email)
    copied.value = true
    clearTimeout(copyTimer)
    copyTimer = setTimeout(() => (copied.value = false), 2500)
  } catch {
    // No clipboard access: select the address so it can be copied by hand.
    window.getSelection().selectAllChildren(email.value)
  }
}

onMounted(() => {
  resizes = new ResizeObserver(render)
  resizes.observe(section.value)
})

useMotion(({ reduced }, context) => {
  if (reduced) return
  moving.value = true
  nextTick(() => {
    if (!moving.value) return
    context.add(() => {
      // The orange runs on under the footer, to the very end of the page.
      const footer = document.querySelector('.footer')
      flood.value.style.bottom = `${-(footer?.getBoundingClientRect().height ?? 0)}px`
      timeline = build()
      ScrollTrigger.create({
        trigger: section.value,
        start: 'top 45%', // the orange arrives with the section, not after a blank screen
        onEnter: () => timeline.timeScale(1).play(),
        onLeaveBack: () => timeline.timeScale(3).reverse(), // taking it back is not a show
        onRefresh: (self) => self.progress > 0 && timeline.play(),
      })
      render()
    })
  })

  return () => {
    moving.value = false
    timeline = null
    section.value.classList.remove('is-flooded')
    Object.assign(at, { flood: 0, ink: 0, x: 0, y: 0, lift: 0, squash: 0 })
    flood.value.style.cssText = ''
  }
})

onBeforeUnmount(() => {
  clearTimeout(copyTimer)
  resizes.disconnect()
})
</script>

<template>
  <section id="contact" ref="section" class="contact on-accent" :class="{ 'is-motion': moving }">
    <div ref="flood" class="contact__flood" aria-hidden="true"></div>
    <span ref="seed" class="contact__seed" aria-hidden="true"></span>
    <div ref="ball" class="contact__ball" data-station="contact" aria-hidden="true"><span></span></div>

    <div class="measure">
      <h2>
        <span class="sr-only">{{ contact.title }}</span>
        <DottedName ref="name" :text="contact.title" />
      </h2>
      <p class="text">{{ contact.text }}</p>
      <div class="write">
        <a ref="email" class="email" :href="`mailto:${profile.email}`">{{ profile.email }}</a>
        <button v-if="live" type="button" class="copy" @click="copy">{{ copied ? ui.contact.copied : ui.contact.copy }}</button>
        <span class="sr-only" aria-live="polite">{{ copied ? ui.contact.copied : '' }}</span>
      </div>
      <ul>
        <li v-for="link in profile.links" :key="link.url"><a :href="link.url">{{ link.label }}</a></li>
      </ul>
      <TossButton />
    </div>
  </section>
</template>

<style scoped>
.contact {
  --dot: var(--ink);
  position: relative;
  isolation: isolate;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  min-height: calc(100svh - var(--header));
  padding: clamp(64px, 12vh, 160px) var(--margin) var(--margin);
}

/* With motion the orange arrives from the dot. */
.contact.is-motion {
  background: none;
}

.contact__flood {
  position: absolute;
  inset: 0;
  z-index: -1;
  background: var(--accent);
  visibility: hidden;
}

/* Where the dot waits before it grows. */
.contact__seed {
  position: absolute;
  top: 22%;
  left: 68%;
  width: clamp(40px, 5vw, 72px);
  aspect-ratio: 1;
  pointer-events: none;
}

.contact__ball {
  display: none;
  position: absolute;
  top: 0;
  left: 0;
  width: 100px;
  height: 100px;
  border-radius: 50%;
  background: var(--accent);
  pointer-events: none;
}

.contact__ball span {
  position: absolute;
  inset: -0.5px;
  border-radius: 50%;
  background: var(--ink);
  opacity: 0;
}

.is-motion .contact__ball {
  display: block;
}

/* The ball is the dot of the i. */
.is-motion h2 :deep(.dotted-i__dot) {
  visibility: hidden;
}

/* The same size as the name in the hero. */
h2 {
  margin-left: -0.016em;
  font-size: var(--size-name);
  letter-spacing: var(--tracking-name);
  line-height: var(--leading-name);
  white-space: nowrap;
}

/* Short, wide screens: the whole ending, title and all, still fits under the header. */
@media (max-height: 760px) and (orientation: landscape) {
  h2 {
    font-size: min(var(--size-name), 28svh - 32px);
  }
}

.text {
  max-width: 20em;
  margin-top: clamp(20px, 5vh, 72px);
  font-size: clamp(1.25rem, 2.4vw, 2.5rem);
  letter-spacing: -0.02em;
  line-height: 1.2;
}

.write {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 16px 32px;
  margin-top: clamp(20px, 5vh, 72px);
}

.email {
  font-size: min(8cqi, 7rem);
  letter-spacing: -0.045em;
  line-height: 1.1;
  text-decoration-thickness: 0.04em;
}

.copy {
  min-height: 48px;
  min-width: 9em;
  padding: 8px 24px;
  border: 2px solid var(--ink);
  border-radius: 999px;
  background: none;
  font-weight: 500;
  cursor: pointer;
}

ul {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 32px;
  margin-top: clamp(20px, 4vh, 40px);
  padding: clamp(16px, 3vh, 24px) 0 0;
  border-top: 1px solid var(--ink);
  list-style: none;
}
</style>

<style>
/* The footer belongs to the orange field: painted here when nothing floods it. */
main:has(.contact:not(.is-motion)) + .footer {
  background: var(--accent);
}
</style>
