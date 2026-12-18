import { useState } from 'react'
import { useI18n } from '../../i18n/I18nProvider.jsx'

// STEP-89: our own height chart (cm at the withers), from the breed standards cited in the post.
// One series, one hue, values labelled at the end of each row; dashed line = pony/horse limit (147 cm).
// Built in HTML so the text stays readable on a phone.
const BREEDS = [
  { es: 'Miniatura', en: 'Miniature', max: 86 },
  { es: 'Shetland', en: 'Shetland', max: 107 },
  { es: 'Welsh (sección A)', en: 'Welsh (Section A)', max: 127 },
  { es: 'Árabe', en: 'Arabian', min: 145, max: 155 },
  { es: 'Azteca', en: 'Azteca', min: 145, max: 160 },
  { es: 'Cuarto de Milla', en: 'Quarter Horse', min: 150, max: 163 },
  { es: 'Pura Sangre Inglés', en: 'Thoroughbred', min: 157, max: 173 },
]
const FROM = 60, TO = 180, PONY = 147
const pct = (cm) => `${((cm - FROM) / (TO - FROM)) * 100}%`

export function BreedChart() {
  const { lang } = useI18n()
  const es = lang === 'es'
  const [on, setOn] = useState(null)
  const value = (b) => (b.min ? `${b.min}–${b.max} cm` : `${es ? 'hasta' : 'up to'} ${b.max} cm`)
  return (
    <figure className="breedchart" style={{ '--pony': pct(PONY) }}>
      <div className="breedchart__rows" role="table" aria-label={es ? 'Alzada por raza' : 'Height by breed'}>
        <div className="breedchart__row breedchart__row--head" role="row" aria-hidden="true">
          <span />
          <span className="breedchart__track"><span className="breedchart__side" style={{ right: `calc(100% - ${pct(PONY)} + 8px)` }}>{es ? 'poni' : 'pony'}</span>
            <span className="breedchart__side" style={{ left: `calc(${pct(PONY)} + 8px)` }}>{es ? 'caballo' : 'horse'}</span></span>
          <span />
        </div>
        {BREEDS.map((b, i) => (
          <div key={b.en} role="row" className={`breedchart__row ${on === i ? 'is-on' : ''} ${on !== null && on !== i ? 'is-dim' : ''}`}
            onPointerEnter={() => setOn(i)} onPointerLeave={() => setOn(null)}>
            <span role="rowheader" className="breedchart__label">{b[lang]}</span>
            <span className="breedchart__track" aria-hidden="true">
              {b.min
                ? <span className="breedchart__bar" style={{ left: pct(b.min), width: `calc(${pct(b.max)} - ${pct(b.min)})` }} />
                : <><span className="breedchart__upto" style={{ width: pct(b.max) }} /><span className="breedchart__dot" style={{ left: pct(b.max) }} /></>}
            </span>
            <span role="cell" className="breedchart__value">{value(b)}</span>
          </div>
        ))}
        <div className="breedchart__row breedchart__row--axis" aria-hidden="true">
          <span />
          <span className="breedchart__track">{[60, 90, 120, 150, 180].map((cm) => <span key={cm} className="breedchart__tick" style={{ left: pct(cm) }}>{cm}</span>)}</span>
          <span className="breedchart__unit">cm</span>
        </div>
      </div>
      <figcaption>
        {es
          ? 'Alzada a la cruz según el estándar de cada raza. Las barras marcan el rango; los puntos, la altura máxima. La línea punteada (147 cm) separa ponis y caballos.'
          : 'Height at the withers by each breed\'s standard. Bars show the range; dots, the maximum height. The dotted line (147 cm) separates ponies from horses.'}
      </figcaption>
    </figure>
  )
}
