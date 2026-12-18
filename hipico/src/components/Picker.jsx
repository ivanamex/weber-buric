import { useId, useLayoutEffect, useRef, useState } from 'react'
import { createPortal, flushSync } from 'react-dom'
import { useI18n } from '../i18n/I18nProvider.jsx'
import { lockScroll } from '../lib/scrollLock.js'
import { HorseTags } from './HorseTags.jsx'
import { Icon } from './Icon.jsx'

const fold = (text) => String(text ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim()

export function Picker({ items, value, onPick, placeholder, filter, horse, resolve = (p) => p, people = [], clearable }) {
  const { t, lang } = useI18n()
  const id = useId()
  const trigger = useRef(null)
  const menu = useRef(null)
  const field = useRef(null)
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [index, setIndex] = useState(0)
  const mobile = open === 'mobile'
  const selected = items.find((item) => item.id === value)
  const needle = fold(query)
  const rank = (item) => needle ? (fold(item.name) === needle ? 0 : fold(item.name).startsWith(needle) ? 1 : 2)
    : Number(!(horse ? item.tags?.includes('escuela') : ['owner', 'instructor'].includes(item.role)))
  const rows = items.filter((item) => (!filter || filter(item)) && fold(item.name).includes(needle))
    .sort((a, b) => rank(a) - rank(b) || String(a.name ?? '').localeCompare(String(b.name ?? ''), lang))
  const close = () => { setOpen(false); setQuery(''); setIndex(0) }
  const show = () => {
    if (open) return
    flushSync(() => setOpen(matchMedia('(max-width: 699px)').matches ? 'mobile' : 'desktop'))
    field.current?.focus({ preventScroll: true })
  }
  const choose = (item) => { field.current?.blur(); close(); onPick(item) }
  useLayoutEffect(() => {
    if (!open) return
    const position = () => {
      const r = trigger.current.getBoundingClientRect()
      const height = window.visualViewport?.height || innerHeight
      const above = r.top > height - r.bottom && height - r.bottom < 320
      const w = Math.min(Math.max(320, r.width), innerWidth - 24)
      if (mobile) {
        menu.current.style.height = height + 'px'
        menu.current.style.top = (window.visualViewport?.offsetTop || 0) + 'px'
      } else Object.assign(menu.current.style, {
        width: w + 'px', left: Math.min(Math.max(12, r.left), innerWidth - w - 12) + 'px',
        top: above ? 'auto' : r.bottom + 5 + 'px', bottom: above ? innerHeight - r.top + 5 + 'px' : 'auto',
        maxHeight: Math.max(100, (above ? r.top : height - r.bottom) - 16) + 'px',
      })
    }
    const outside = (e) => { if (!trigger.current?.contains(e.target) && !menu.current?.contains(e.target)) close() }
    const escape = (e) => {
      if (e.key !== 'Escape') return
      e.preventDefault()
      e.stopPropagation()
      close()
    }
    const release = mobile && lockScroll()
    position()
    document.addEventListener('pointerdown', outside)
    window.addEventListener('keydown', escape, true)
    window.addEventListener('resize', position)
    window.addEventListener('scroll', position, true)
    window.visualViewport?.addEventListener('resize', position)
    return () => {
      if (release) release()
      document.removeEventListener('pointerdown', outside)
      window.removeEventListener('keydown', escape, true)
      window.removeEventListener('resize', position)
      window.removeEventListener('scroll', position, true)
      window.visualViewport?.removeEventListener('resize', position)
    }
  }, [open, mobile])
  const keys = (e) => {
    if (e.key === 'Tab') return close()
    if (!['ArrowUp', 'ArrowDown', 'Enter'].includes(e.key)) return
    e.preventDefault()
    if (!open) return show()
    if (e.key === 'Enter') return rows[index] && choose(rows[index])
    const next = Math.max(0, Math.min(rows.length - 1, index + (e.key === 'ArrowDown' ? 1 : -1)))
    setIndex(next)
    document.getElementById(id + next)?.scrollIntoView({ block: 'nearest' })
  }
  const input = (inSheet) => <input ref={inSheet || !mobile ? field : null} className="input" role="combobox"
    aria-label={placeholder} aria-expanded={!!open} aria-controls={open ? id : undefined} aria-autocomplete="list"
    aria-activedescendant={open && rows[index] ? id + index : undefined} autoComplete="off"
    placeholder={placeholder} value={open ? query : selected?.name || ''} onFocus={show} onClick={show}
    onChange={(e) => { show(); setQuery(e.target.value); setIndex(0) }} onKeyDown={keys} />
  const options = <div className="picker-list" role="listbox" id={id}>
    {!rows.length && <p className="small muted">{t('profiles.none')}</p>}
    {rows.map((item, n) => {
      const path = horse ? item.photos?.find((p) => !item.hiddenPhotos?.includes(p)) : item.photo
      const groom = item.groom || people.find((i) => i.id === item.groomId)?.name
      return <button key={item.id} type="button" tabIndex={-1} role="option" id={id + n} aria-selected={n === index}
        onMouseDown={(e) => e.preventDefault()} onClick={() => choose(item)}>
        {path ? <img className="staff-face" src={resolve(path)} alt="" loading="lazy" /> : <span className="staff-face"><Icon name={horse ? 'horseHead' : 'helmet'} size={22} /></span>}
        <span className="grow"><strong>{item.name}</strong><small className="muted">{horse ? (item.subtitle ?? groom) : item.subtitle || (item.role && t('team.' + item.role))}</small></span>
        {horse && <HorseTags horse={item} />}
      </button>
    })}
  </div>
  return <div ref={trigger} className="picker">
    <Icon name="search" size={19} />{input(false)}
    {clearable && selected && <button className="iconbtn" type="button" aria-label={t('stable.remove')} onClick={() => choose(null)}><Icon name="x" size={16} /></button>}
    {open && createPortal(mobile
      ? <div className="picker-mobile" ref={menu} onClick={(e) => { if (e.target === e.currentTarget) close() }}>
          <div role="dialog" aria-modal="true" aria-label={placeholder}>
            <div className="row gap-sm">{input(true)}<button className="iconbtn" type="button" onClick={close} aria-label={t('common.close')}><Icon name="x" size={20} /></button></div>
            {options}
          </div>
        </div>
      : <div className="picker-popup" ref={menu}>{options}</div>, document.body)}
  </div>
}

export function HorsePicker(props) {
  const { t } = useI18n()
  return <Picker horse placeholder={t('profiles.findHorse')} {...props} />
}
export function PersonPicker(props) {
  const { t } = useI18n()
  return <Picker placeholder={t('profiles.findPerson')} {...props} />
}
