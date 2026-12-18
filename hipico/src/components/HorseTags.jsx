import { useI18n } from '../i18n/I18nProvider.jsx'

const colors = { escuela: 'sage', privado: 'slate', renta: 'mustard', venta: 'terracotta' }
export const tags = Object.keys(colors)

export function HorseTags({ horse }) {
  const { t } = useI18n()
  if (!horse.tags?.length) return null
  return <span className="row wrap gap-sm">
    {horse.tags.map((tag) => <span key={tag} className={'horse-label c-' + colors[tag]}>{t('stable.' + tag)}</span>)}
  </span>
}
