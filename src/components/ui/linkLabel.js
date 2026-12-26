// "https://www.woodcoder.com/x" reads as "woodcoder.com"; repositories read as "GitHub".
export function linkLabel(url) {
  const host = new URL(url).hostname.replace(/^www\./, '')
  return host === 'github.com' ? 'GitHub' : host
}
