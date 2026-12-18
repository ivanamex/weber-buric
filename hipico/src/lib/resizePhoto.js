import { frameColor } from '../data/shop.js'

export async function resizePhoto(file) {
  try {
    const bmp = await createImageBitmap(file)
    const scale = Math.min(1, 1200 / bmp.height, 1600 / bmp.width)
    const c = document.createElement('canvas')
    c.width = Math.round(bmp.width * scale)
    c.height = Math.round(bmp.height * scale)
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height)
    let bg = ''
    try {
      const tiny = document.createElement('canvas')
      tiny.height = 48
      tiny.width = Math.max(1, Math.round((48 * bmp.width) / bmp.height))
      const g = tiny.getContext('2d', { willReadFrequently: true })
      g.fillStyle = '#FFFFFF'
      g.fillRect(0, 0, tiny.width, tiny.height)
      g.drawImage(bmp, 0, 0, tiny.width, tiny.height)
      bg = frameColor(g.getImageData(0, 0, tiny.width, tiny.height).data, tiny.width, tiny.height)
    } catch { /* not known: shown as a photo */ }
    const blob = await new Promise((r) => c.toBlob(r, 'image/webp', 0.8))
    return { file: blob ? new File([blob], file.name.replace(/\.[^.]+$/, '') + '.webp', { type: 'image/webp' }) : file, bg }
  } catch {
    return { file, bg: '' }
  }
}
