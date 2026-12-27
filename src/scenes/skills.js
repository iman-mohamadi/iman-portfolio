// Which projects use which skill, from the stack lists alone.

// Names that differ only in how they are written.
const ALIASES = { Drizzle: 'Drizzle ORM' }
const key = (name) => (ALIASES[name] ?? name).replace(/ \d+$/, '')

export const uses = (project, skill) => project.stack.some((item) => key(item) === key(skill))
