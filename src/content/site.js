// Single source of truth for every word on the site.
// Facts come from the CV and the public code. Do not add numbers, clients or claims that are not here.

export const profile = {
  name: 'Iman Mohammadi',
  role: 'Senior Full-Stack Developer',
  focus: ['3D Web & Interactive Experiences', 'AI-Assisted Engineering'],
  place: 'Tehran, Iran',
  statement: 'I build web applications people can touch: hotels you can book, furniture you can stretch, cities you can drive.',
  summary: 'Full-stack developer building web applications since 2017, from Vue, Nuxt, React and Next.js interfaces to Node.js APIs and PostgreSQL.',
  email: 'im.enzo.021@gmail.com',
  links: [
    { label: 'GitHub', url: 'https://github.com/iman-mohamadi' },
    { label: 'LinkedIn', url: 'https://www.linkedin.com/in/iman-mohammadiii/' },
    { label: 'Download CV', url: '/iman-mohammadi-cv.pdf' },
  ],
}

// `chapter: true` gets a full-screen scene and a case page. The others go in the smaller grid.
export const projects = [
  {
    slug: 'woodcoder', name: 'Woodcoder', chapter: true, field: 'light',
    stack: ['Vue', 'Three.js', 'WebGL'], url: 'https://woodcoder.com', context: 'Arnika Mehr Kish',
    line: 'Furniture you can stretch.',
    text: 'Online furniture designer. Customers resize a piece and watch its geometry and materials rebuild in real time.',
    role: 'Lead front-end architecture and development',
    details: ['Parametric 3D configurator built with Vue, Three.js and WebGL.', 'Geometry and materials update while the customer changes the size.'],
  },
  {
    slug: 'hotelyar', name: 'Hotelyar', chapter: true, field: 'dark',
    stack: ['Nuxt', 'SSR', 'Tailwind CSS'], url: 'https://hotelyar.com', context: 'Arnika Mehr Kish',
    line: 'Every window is a night.',
    text: 'Hotel booking platform with search, reservation and B2B management interfaces.',
    role: 'Lead front-end architecture and development',
    details: ['Search, reservation and B2B management interfaces.', 'Server-side rendering with Nuxt, plus code splitting and caching.'],
  },
  {
    slug: 'raya-ui', name: 'Raya UI', chapter: true, field: 'accent',
    stack: ['Vue 3', 'Nuxt 4', 'TypeScript', 'Reka UI'], url: 'https://raya-ui.com', context: 'Open source',
    line: 'Thirty components, one command.',
    install: 'npx raya-ui@latest add wheel-picker',
    text: 'My open-source library of 30 Vue components with its own npm command-line tool.',
    role: 'Creator and maintainer',
    details: ['Components install into a project through a command-line tool on npm.', 'Full file manager with drag and drop, keyboard navigation, conflict handling and right-to-left layouts.', '115 unit and component tests, plus Playwright accessibility, visual and performance suites.'],
  },
  {
    slug: '3d-store', name: '3D E-Commerce Platform', chapter: true, field: 'dark',
    stack: ['Next.js', 'PostgreSQL', 'Drizzle', 'Three.js'], url: 'https://github.com/iman-mohamadi/3D-E-Commerce-Starter', context: 'Personal project',
    line: 'The last item sells once.',
    text: 'White-label store with a 3D storefront, admin panel and in-browser product studio.',
    role: 'Design and development',
    details: ['Storefront, admin preview and product studio share one Three.js engine.', 'Checkout re-prices every cart on the server and claims stock inside one database transaction.', '15 automated checkout checks cover coupons, failed payments and stock recovery.'],
  },
  {
    slug: '3d-city', name: 'Interactive 3D City', chapter: true, field: 'light',
    stack: ['JavaScript', 'Three.js', 'Rapier', 'Vite'], url: 'https://github.com/iman-mohamadi/portfolio', context: 'Personal project',
    line: 'A portfolio you can drive.',
    drive: { label: 'Drive the full city', url: 'https://car.iman-mhmdi.ir/' },
    text: 'Drivable city with rigid-body car physics, traffic, weather and a day and night cycle.',
    role: 'Design and development',
    details: ['Instanced rendering, distance culling and adaptive resolution keep it fast across devices.', 'A 2D version loads when WebGL is missing.', 'Every push is built and smoke-tested in GitHub Actions.'],
  },
  { slug: 'football-bot', name: 'Football Fixtures Bot', field: 'light', stack: ['Node.js', 'TypeScript', 'PostgreSQL', 'Docker'], url: 'https://github.com/iman-mohamadi/Football-Fixtures-Telegram-Bot', text: 'Bilingual Telegram service that switches data providers when one fails and avoids duplicate alerts. Covered by 167 automated tests.' },
  { slug: 'url-shortener', name: 'URL Shortener API', field: 'dark', stack: ['Fastify', 'Prisma', 'PostgreSQL', 'Redis'], url: 'https://github.com/iman-mohamadi/url-shortner-api', text: 'Buffers clicks in Redis and saves them in batches. Includes SMS login, JWT sessions and visitor analytics.' },
  { slug: 'rizo-tools', name: 'Rizo Tools', field: 'light', stack: ['Next.js', 'React', 'TypeScript'], url: 'https://tools.rizo.top', text: '43 developer utilities that run in the browser and never upload user data.' },
  { slug: 'tricup', name: 'Tricup', field: 'accent', stack: ['Next.js', 'Tailwind CSS'], url: 'https://tricup.ir', text: 'World Cup 2026 match prediction and scoring platform. Founder.' },
]

export const jobs = [
  { years: '2024 – Present', role: 'Senior Frontend Developer', company: 'Arnika Mehr Kish', text: 'Lead front-end architecture and development for Hotelyar and Woodcoder.' },
  { years: '2020 – 2023', role: 'Frontend Web Developer', company: 'Dewzilla', text: 'Built and maintained enterprise web applications with Vue and Nuxt, and a reusable UI component system.' },
  { years: '2017 – 2020', role: 'Frontend Developer', company: 'GSI Telecom', text: 'Built telecom management interfaces with Vue and Bootstrap, and modernized legacy HTML and CSS.' },
]

export const ai = {
  title: 'I plan. Agents build. Tests decide.',
  points: [
    'Break large features into written plans, then coordinate coding agents from specification to production-ready code.',
    'Set project rules that agents must follow.',
    'Check agent output with automated tests, type checking and CI.',
  ],
}

export const skills = [
  { group: 'Frontend', items: ['JavaScript', 'TypeScript', 'Vue 3', 'Nuxt', 'React', 'Next.js', 'Pinia', 'Zustand', 'Redux', 'Tailwind CSS', 'SCSS'] },
  { group: 'Backend', items: ['Node.js', 'Express', 'Fastify', 'Nitro', 'Python (FastAPI)', 'REST APIs', 'GraphQL', 'JWT', 'Zod'] },
  { group: 'Databases', items: ['PostgreSQL', 'Redis', 'Drizzle ORM', 'Prisma'] },
  { group: '3D & Creative', items: ['Three.js', 'React Three Fiber', 'WebGL', 'GLSL', 'GSAP', 'glTF', 'Rapier'] },
  { group: 'AI Engineering', items: ['Coding agents (Claude, Cursor)', 'Agentic workflows', 'Prompt engineering'] },
  { group: 'Quality & Delivery', items: ['Vitest', 'Playwright', 'axe', 'GitHub Actions', 'Docker', 'Vite', 'Vercel'] },
]

export const contact = { title: 'Say hi', text: 'Have a product that needs a senior full-stack developer? Write to me.' }

export const notFound = { title: 'Page not found', link: 'Back to the home page' }

export const skipLink = 'Skip to content'

// Interface labels.
export const ui = {
  nav: { work: 'Work', about: 'About', contact: 'Contact' },
  headings: { work: 'Selected work', more: 'More work', experience: 'Experience', skills: 'Skills' },
  role: 'Role',
  context: 'Made at',
  stack: 'Stack',
  link: 'Link',
  details: 'Details',
  viewProject: 'View project',
  next: 'Next project',
  backToTop: 'Back to top',
  toss: 'Toss the dot',
  contact: { copy: 'Copy email', copied: 'Copied' },
  resize: { label: 'Width of the drawer unit', drawers: 'drawers', open: 'Press Enter to open a drawer' },
  booking: { label: 'Choose nights', floor: 'Floor', night: 'Night' },
  rail: { label: 'Browse the rail', items: ['Striped shirt', 'T-shirt', 'Hoodie'] },
  raya: {
    copy: 'Copy the install command', copied: 'Copied', dark: 'Dark mode', check: 'Checkbox', slider: 'Slider',
    input: 'Input', hint: 'Type here', tabs: 'About the library', tabNames: ['CLI', 'Files', 'Tests'],
    radio: 'Radio group', options: ['First', 'Second', 'Third'],
  },
}
