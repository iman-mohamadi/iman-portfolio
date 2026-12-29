// Loads an effect only when its section is near, and takes it off again with the motion.
// `load()` returns a promise of start(element), which returns its own cleanup, or null if it cannot run.
export function whenNear(element, load, onFail) {
  let clear
  let gone = false
  const near = new IntersectionObserver(
    async ([entry]) => {
      if (!entry.isIntersecting) return
      near.disconnect()
      const mounted = await load().then((m) => !gone && m.default(element)).catch(() => null)
      if (gone) return mounted?.()
      if (mounted) clear = mounted
      else onFail?.()
    },
    { rootMargin: '200% 0px' },
  )
  near.observe(element)
  return () => {
    gone = true
    near.disconnect()
    clear?.()
  }
}
