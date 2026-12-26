// Vite plugin: records which modules ended up in which client chunk, for the budget check.
export function chunkModules() {
  return {
    name: 'chunk-modules',
    apply: 'build',
    generateBundle(_options, bundle) {
      if (this.environment.name !== 'client') return
      const chunks = {}
      for (const file of Object.values(bundle)) {
        if (file.type !== 'chunk') continue
        chunks[file.fileName] = { imports: file.imports, modules: file.moduleIds }
      }
      this.emitFile({ type: 'asset', fileName: '.vite/chunks.json', source: JSON.stringify(chunks) })
    },
  }
}
