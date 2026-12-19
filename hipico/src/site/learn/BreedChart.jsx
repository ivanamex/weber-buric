import { useState } from 'react'
import { useI18n } from '../../i18n/I18nProvider.jsx'

// STEP-89: our own height chart (cm at the withers), from the breed standards cited in the post.
// One series, one hue, values labelled at the end of each row; dashed line = pony/horse limit (147 cm).
// Built in HTML so the text stays readable on a phone.
const BREEDS = [
  { es: 'Miniatura', fr: 'Miniature', ru: 'Миниатюрная', en: 'Miniature', max: 86 },
  { es: 'Shetland', fr: 'Shetland', ru: 'Шетлендский пони', en: 'Shetland', max: 107 },
  { es: 'Welsh (sección A)', fr: 'Welsh (section A)', ru: 'Уэльский (секция A)', en: 'Welsh (Section A)', max: 127 },
  { es: 'Árabe', fr: 'Arabe', ru: 'Арабская', en: 'Arabian', min: 145, max: 155 },
  { es: 'Azteca', fr: 'Azteca', ru: 'Ацтека', en: 'Azteca', min: 145, max: 160 },
  { es: 'Cuarto de Milla', fr: 'Quarter Horse', ru: 'Квотерхорс', en: 'Quarter Horse', min: 150, max: 163 },
  { es: 'Pura Sangre Inglés', fr: 'Pur-sang anglais', ru: 'Чистокровная верховая', en: 'Thoroughbred', min: 157, max: 173 },
]
const FROM = 60, TO = 180, PONY = 147
const pct = (cm) => `${((cm - FROM) / (TO - FROM)) * 100}%`

export function BreedChart() {
  const { lang } = useI18n()
  const L = (o) => o[lang] || o.en
  const [on, setOn] = useState(null)
  const unit = L({ es: 'cm', en: 'cm', fr: 'cm', ru: 'см' })
  const value = (b) => (b.min ? `${b.min}–${b.max} ${unit}` : `${L({ es: 'hasta', en: 'up to', fr: "jusqu'à", ru: 'до' })} ${b.max} ${unit}`)
  return (
    <figure className="breedchart" style={{ '--pony': pct(PONY) }}>
      <div className="breedchart__rows" role="table" aria-label={L({ es: 'Alzada por raza', en: 'Height by breed', fr: 'Taille par race', ru: 'Рост по породам' })}>
        <div className="breedchart__row breedchart__row--head" role="row" aria-hidden="true">
          <span />
          <span className="breedchart__track"><span className="breedchart__side" style={{ right: `calc(100% - ${pct(PONY)} + 8px)` }}>{L({ es: 'poni', en: 'pony', fr: 'poney', ru: 'пони' })}</span>
            <span className="breedchart__side" style={{ left: `calc(${pct(PONY)} + 8px)` }}>{L({ es: 'caballo', en: 'horse', fr: 'cheval', ru: 'лошадь' })}</span></span>
          <span />
        </div>
        {BREEDS.map((b, i) => (
          <div key={b.en} role="row" className={`breedchart__row ${on === i ? 'is-on' : ''} ${on !== null && on !== i ? 'is-dim' : ''}`}
            onPointerEnter={() => setOn(i)} onPointerLeave={() => setOn(null)}>
            <span role="rowheader" className="breedchart__label">{L(b)}</span>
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
          <span className="breedchart__unit">{unit}</span>
        </div>
      </div>
      <figcaption>
        {L({
          es: 'Alzada a la cruz según el estándar de cada raza. Las barras marcan el rango; los puntos, la altura máxima. La línea punteada (147 cm) separa ponis y caballos.',
          en: 'Height at the withers by each breed\'s standard. Bars show the range; dots, the maximum height. The dotted line (147 cm) separates ponies from horses.',
          fr: 'Taille au garrot selon le standard de chaque race. Les barres indiquent la fourchette ; les points, la taille maximale. La ligne pointillée (147 cm) sépare poneys et chevaux.',
          ru: 'Рост в холке по стандарту каждой породы. Полосы — диапазон, точки — максимальный рост. Пунктир (147 см) отделяет пони от лошадей.',
        })}
      </figcaption>
    </figure>
  )
}
