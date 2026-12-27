import { describe, expect, it } from 'vitest'
import { projects, skills } from '../../src/content/site.js'
import { rollAt, spokeAt } from '../../src/scenes/experience.js'
import { uses } from '../../src/scenes/skills.js'

const bySkill = (skill) => projects.filter((p) => uses(p, skill)).map((p) => p.slug)

describe('the rolling dot', () => {
  it('turns once for every circumference it travels', () => {
    const radius = 14
    expect(rollAt(1, 2 * Math.PI * radius * 3, radius).turn).toBeCloseTo(1080)
    expect(rollAt(0.5, 1000, radius).distance).toBe(500)
    expect(rollAt(2, 1000, radius).distance).toBe(1000)
  })

  it('arrives and leaves as a plain circle', () => {
    expect([spokeAt(0), spokeAt(1), spokeAt(0.5)]).toEqual([0, 0, 1])
  })
})

describe('skills and projects', () => {
  it('matches names across version numbers and Drizzle', () => {
    expect(bySkill('Nuxt')).toContain('raya-ui') // listed as Nuxt 4
    expect(bySkill('Vue 3')).toContain('raya-ui')
    expect(bySkill('Drizzle ORM')).toEqual(['3d-store'])
  })

  it('does not match one name inside another', () => {
    expect(bySkill('React Three Fiber')).toEqual(projects.filter((p) => p.stack.includes('React Three Fiber')).map((p) => p.slug))
    expect(bySkill('JavaScript')).toEqual(projects.filter((p) => p.stack.includes('JavaScript')).map((p) => p.slug))
  })

  it('finds something for a fair share of the list', () => {
    const all = skills.flatMap((set) => set.items)
    expect(all.filter((skill) => bySkill(skill).length).length).toBeGreaterThan(10)
  })
})
