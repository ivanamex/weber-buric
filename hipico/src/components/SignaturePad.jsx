import { useEffect, useRef, useState } from 'react'
import { useI18n } from '../i18n/I18nProvider.jsx'

/** STEP-98: sign with a finger (or mouse). onChange(dataUrl | null): a PNG once there are enough strokes. */
export function SignaturePad({ onChange, label }) {
  const { t } = useI18n()
  const ref = useRef(null)
  const drawing = useRef(false)
  const points = useRef(0)
  const [empty, setEmpty] = useState(true)
  useEffect(() => {
    const c = ref.current
    const fit = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2)
      const { width, height } = c.getBoundingClientRect()
      if (!width) return
      c.width = Math.round(width * ratio); c.height = Math.round(height * ratio)
      const g = c.getContext('2d')
      g.setTransform(ratio, 0, 0, ratio, 0, 0)
      g.lineWidth = 2.4; g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = '#1F2A22'
    }
    fit()
    const ro = new ResizeObserver(() => { if (points.current === 0) fit() })
    ro.observe(c)
    return () => ro.disconnect()
  }, [])
  const at = (e) => { const r = ref.current.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] }
  const down = (e) => {
    e.preventDefault()
    ref.current.setPointerCapture(e.pointerId)
    drawing.current = true
    const g = ref.current.getContext('2d'); const [x, y] = at(e)
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + 0.1, y + 0.1); g.stroke()
  }
  const move = (e) => {
    if (!drawing.current) return
    const g = ref.current.getContext('2d'); const [x, y] = at(e)
    g.lineTo(x, y); g.stroke()
    points.current += 1
  }
  const up = () => {
    if (!drawing.current) return
    drawing.current = false
    const ok = points.current > 12
    setEmpty(!ok)
    onChange(ok ? ref.current.toDataURL('image/png') : null)
  }
  const clear = () => {
    const c = ref.current
    c.getContext('2d').clearRect(0, 0, c.width, c.height)
    points.current = 0
    setEmpty(true)
    onChange(null)
  }
  return (
    <div className="sigpad">
      <div className="sigpad__head"><span>{label}</span>{!empty && <button type="button" className="tlink" onClick={clear}>{t('consents.clear')}</button>}</div>
      <canvas ref={ref} className="sigpad__canvas" aria-label={label} role="img"
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} />
      {empty && <p className="sigpad__hint" aria-hidden="true">{t('consents.signHere')}</p>}
    </div>
  )
}
