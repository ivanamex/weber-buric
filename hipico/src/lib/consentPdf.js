// STEP-98B: a signed document as a real PDF, built on the phone (iOS can't print from an installed web app).
import { docBlocks } from '../data/consents.js'

/** Characters the PDF's built-in font can't draw → close equivalents. */
const clean = (s) => String(s ?? '').replace(/[→]/g, '->').replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/[–—]/g, '-').replace(/…/g, '...')

/**
 * data: { club, title, rider, body, answers: [[label, value]], choice, signature, signer, record: [[label, value]], footer }
 * → Blob (application/pdf)
 */
const GREEN = [46, 83, 57]
const INK = [34, 34, 30]
const MUTED = [110, 104, 92]

async function logoData() {
  try {
    const blob = await (await fetch('/logo-green.png')).blob()
    return await new Promise((res) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => res(null); r.readAsDataURL(blob) })
  } catch { return null }
}

/**
 * data: { club, contact: { place, phone, email, web }, title, facts: [[label, value]], body, answersTitle, answers: [[label, value]],
 *         choice, signature, signer, record: [[label, value]], footer, pageLabel: (i, n) => string }
 * → Blob (application/pdf), A4 with the club's letterhead on every page.
 */
export async function consentPdf(data) {
  const { jsPDF } = await import('jspdf')
  const logo = await logoData()
  const pdf = new jsPDF({ unit: 'mm', format: 'a4' })
  const W = 210, H = 297, M = 18, maxW = W - M * 2, top = 40, bottom = H - 22
  pdf.setFont('helvetica', 'normal')
  pdf.setFontSize(7.5)
  const footer = pdf.splitTextToSize(clean(data.footer), maxW - 30)
  const footerExtra = (footer.length - 1) * 3.2
  let y = top
  const newPage = () => { pdf.addPage(); y = top }
  const ensure = (h) => { if (y + h > bottom - footerExtra) newPage() }
  const font = (size, bold, color = INK) => { pdf.setFont('helvetica', bold ? 'bold' : 'normal'); pdf.setFontSize(size); pdf.setTextColor(...color) }
  const text = (s, { size = 10.5, bold = false, gap = 1.6, color = INK, indent = 0 } = {}) => {
    font(size, bold, color)
    const lines = pdf.splitTextToSize(clean(s), maxW - indent)
    const lh = size * 0.42
    for (const line of lines) { ensure(lh); pdf.text(line, M + indent, y + lh * 0.8); y += lh }
    y += gap
  }
  // Title + the facts box (first page)
  text(data.title, { size: 18, bold: true, gap: 4, color: GREEN })
  const colW = maxW / 2 - 4
  font(10.5, true)
  const facts = data.facts.map(([label, value]) => [label, pdf.splitTextToSize(clean(value), colW - 4)])
  const rows = []
  for (let i = 0; i < facts.length; i += 2) {
    const row = facts.slice(i, i + 2)
    rows.push({ row, height: 11 + (Math.max(...row.map(([, lines]) => lines.length)) - 1) * 4.6 })
  }
  const boxH = rows.reduce((sum, r) => sum + r.height, 4)
  ensure(boxH)
  pdf.setFillColor(242, 239, 230); pdf.setDrawColor(214, 208, 192)
  pdf.roundedRect(M, y, maxW, boxH, 2.5, 2.5, 'FD')
  y += 1
  for (const { row, height } of rows) {
    row.forEach(([label, lines], col) => {
      const x = M + 5 + col * (colW + 4)
      font(7.5, true, MUTED); pdf.text(clean(label).toUpperCase(), x, y + 5)
      font(10.5, true, INK); pdf.text(lines, x, y + 9.6)
    })
    y += height
  }
  y += 10
  for (const b of docBlocks(data.body)) {
    if (b.t === 'h') { y += 2; text(b.text, { size: 11.5, bold: true, gap: 1.2, color: GREEN }) }
    else if (b.t === 'ul') for (const it of b.items) text('•  ' + it, { gap: 1, indent: 2 })
    else text(b.text, { gap: 2.4 })
  }
  if (data.answers?.length) {
    y += 3; text(data.answersTitle, { size: 11.5, bold: true, gap: 1.5, color: GREEN })
    for (const [k, v] of data.answers) { text(k, { size: 8.5, bold: true, gap: 0.4, color: MUTED }); text(v || '-', { gap: 2 }) }
  }
  if (data.choice) { y += 3; text(data.choice, { bold: true, gap: 3 }) }
  // The signature
  y += 4; ensure(46)
  try {
    const p = pdf.getImageProperties(data.signature)
    const w = 70, h = Math.min(30, (p.height / p.width) * w)
    pdf.addImage(data.signature, 'PNG', M, y, w, h); y += h + 1
  } catch { /* unreadable image: the record still says who signed */ }
  pdf.setDrawColor(60, 60, 55); pdf.setLineWidth(0.3); pdf.line(M, y, M + 80, y); y += 4.5
  text(data.signer, { bold: true, gap: 6 })
  // The record
  ensure(24)
  text(data.recordTitle, { size: 9, bold: true, gap: 1.2, color: GREEN })
  for (const [k, v] of data.record) { text(k, { size: 7.5, bold: true, gap: 0.2, color: MUTED }); text(v, { size: 8.5, gap: 1.2 }) }

  // Letterhead and footer on every page
  const n = pdf.getNumberOfPages()
  for (let i = 1; i <= n; i++) {
    pdf.setPage(i)
    if (logo) { try { pdf.addImage(logo, 'PNG', M, 10, 13, 17.2) } catch { /* no logo */ } }
    const tx = logo ? M + 17 : M
    font(13, true, GREEN); pdf.text(clean(data.club), tx, 17)
    font(8.5, false, MUTED); pdf.text(clean(data.contact.place), tx, 22)
    font(8, false, MUTED)
    ;[data.contact.phone, data.contact.email, data.contact.web].filter(Boolean).forEach((line, j) => pdf.text(clean(line), W - M, 14 + j * 4.2, { align: 'right' }))
    pdf.setDrawColor(...GREEN); pdf.setLineWidth(0.6); pdf.line(M, 31, W - M, 31)
    pdf.setDrawColor(214, 208, 192); pdf.setLineWidth(0.3); pdf.line(M, H - 15 - footerExtra, W - M, H - 15 - footerExtra)
    font(7.5, false, MUTED)
    pdf.text(footer, M, H - 10 - footerExtra)
    pdf.text(clean(data.pageLabel(i, n)), W - M, H - 10, { align: 'right' })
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
