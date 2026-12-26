import { ViteSSG } from 'vite-ssg'
import App from './App.vue'
import { routes, scrollBehavior } from './router.js'
import './styles/tokens.css'
import './styles/base.css'
import './styles/drawings.css'
import './styles/intro.css'

export const createApp = ViteSSG(App, { routes, scrollBehavior })
