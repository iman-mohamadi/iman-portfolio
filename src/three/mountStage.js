// Loads Three.js only when a 3D drawing is about one screen away. No static import of it here.

// `build(stageModule)` returns the group to draw. Call the returned function on unmount.
export function mountStage(container, build, onReady, onFail) {
  let view = null
  let cancelled = false

  const near = new IntersectionObserver(
    async ([entry]) => {
      if (!entry.isIntersecting) return
      near.disconnect()
      try {
        const { getStage } = await import('./stage.js')
        const stage = !cancelled && getStage()
        if (!stage) return cancelled || onFail?.()
        const root = await build()
        if (cancelled) return
        view = stage.attach(container, root)
        onReady?.(view, stage)
      } catch (error) {
        console.warn('3D unavailable, keeping the drawing', error) // a failed download, say
        if (!cancelled) onFail?.()
      }
    },
    { rootMargin: '100% 0px' },
  )
  near.observe(container)

  return () => {
    cancelled = true
    near.disconnect()
    view?.release()
  }
}
