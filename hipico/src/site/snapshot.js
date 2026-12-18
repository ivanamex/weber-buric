// A fresh browser request replaces this public build snapshot after hydration.
export let snapshot = {}
export function setSnapshot(data) {
  snapshot = data
}

export function responsive(src, sizes) {
  const image = snapshot.images?.[src]
  return image ? { ...image, sizes } : {}
}
