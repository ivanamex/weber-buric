// STEP-98B: a signed document as a real PDF, built on the phone (iOS can't print from an installed web app).
import { docBlocks } from '../data/consents.js'

/** Characters the PDF's built-in font can't draw → close equivalents. */
const clean = (s) => String(s ?? '').replace(/[→]/g, '->').replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/[–—]/g, '-').replace(/…/g, '...')

/**
 * data: { club, title, rider, body, answers: [[label, value]], choice, signature, signer, record: [[label, value]], footer }
 * → Blob (application/pdf)
 */
export async function consentPdf(data) {
  const { jsPDF } = await import('jspdf')
  const pdf = new jsPDF({ unit: 'mm', format: 'a4' })
  const W = 210, M = 18, maxW = W - M * 2, bottom = 297 - 18
  let y = M
  const ensure = (h) => { if (y + h > bottom) { pdf.addPage(); y = M } }
  const text = (s, { size = 10.5, bold = false, gap = 1.6, color = [34, 34, 30] } = {}) => {
    pdf.setFont('helvetica', bold ? 'bold' : 'normal'); pdf.setFontSize(size); pdf.setTextColor(...color)
    const lines = pdf.splitTextToSize(clean(s), maxW)
    const lh = size * 0.42
    for (const line of lines) { ensure(lh); pdf.text(line, M, y + lh * 0.8); y += lh }
    y += gap
  }
  text(data.club, { size: 9, color: [110, 104, 92], gap: 1 })
  text(data.title, { size: 17, bold: true, gap: 2 })
  text(data.rider, { size: 10.5, gap: 5 })
  for (const b of docBlocks(data.body)) {
    if (b.t === 'h') { y += 2; text(b.text, { size: 11.5, bold: true, gap: 1.2 }) }
    else if (b.t === 'ul') for (const it of b.items) text('•  ' + it, { gap: 1 })
    else text(b.text, { gap: 2.4 })
  }
  if (data.answers?.length) {
    y += 3; text(data.answersTitle, { size: 11.5, bold: true, gap: 1.5 })
    for (const [k, v] of data.answers) { text(k, { size: 9, bold: true, gap: 0.4, color: [90, 84, 72] }); text(v || '-', { gap: 2 }) }
  }
  if (data.choice) { y += 3; text(data.choice, { bold: true, gap: 3 }) }
  // The signature
  y += 4; ensure(42)
  try {
    const p = pdf.getImageProperties(data.signature)
    const w = 70, h = Math.min(32, (p.height / p.width) * w)
    pdf.addImage(data.signature, 'PNG', M, y, w, h); y += h + 1
  } catch { /* an unreadable image: the record still says who signed */ }
  pdf.setDrawColor(60, 60, 55); pdf.line(M, y, M + 80, y); y += 4
  text(data.signer, { bold: true, gap: 5 })
  // The record
  ensure(10)
  pdf.setFillColor(238, 241, 232)
  const startY = y
  for (const [k, v] of data.record) { text(k, { size: 8.5, bold: true, gap: 0.3, color: [90, 84, 72] }); text(v, { size: 9, gap: 1.4 }) }
  pdf.setDrawColor(200, 205, 190); pdf.line(M, startY - 2, M + maxW, startY - 2)
  // Page numbers
  const n = pdf.getNumberOfPages()
  for (let i = 1; i <= n; i++) {
    pdf.setPage(i); pdf.setFont('helvetica', 'normal'); pdf.setFontSize(8); pdf.setTextColor(130, 124, 112)
    pdf.text(clean(`${data.footer} · ${i} / ${n}`), W / 2, 297 - 9, { align: 'center' })
  }
  return pdf.output('blob')
}

/** Phones: the share sheet with the file (Files, WhatsApp, email). Computers: a download. */
export async function deliverPdf(blob, name) {
  const file = new File([blob], name, { type: 'application/pdf' })
  if (navigator.canShare?.({ files: [file] }) && /iPhone|iPad|Android/i.test(navigator.userAgent)) {
    try { await navigator.share({ files: [file], title: name }); return 'shared' } catch (e) { if (e?.name === 'AbortError') return 'cancelled' }
  }
  const url = URL.createObjectURL(blob)
  const a = Object.assign(document.createElement('a'), { href: url, download: name })
  document.body.appendChild(a); a.click(); a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 30000)
  return 'downloaded'
}
