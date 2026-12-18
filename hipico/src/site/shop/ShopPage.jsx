import { useCallback, useEffect, useRef, useState } from 'react'
import { Navigate, useSearchParams } from 'react-router-dom'
import { useI18n } from '../../i18n/I18nProvider.jsx'
import { homePath } from '../routes.js'
import { SiteDialog } from '../ServiceSheet.jsx'
import { ContactForm } from '../ContactForm.jsx'
import { BIG } from '../content.js'
import { ShopCatalog, CartDrawer, ShopQuiet, ShopIcons, WishDrawer } from './ShopParts.jsx'
import { ShopCheckout } from './Checkout.jsx'
import { openCart, useShop } from './shopApi.js'

/** /tienda and /en/shop: FreeRide Equestrian sold by the club. */
export default function ShopPage() {
  const { t, lang } = useI18n()
  const data = useShop()
  const [params, setParams] = useSearchParams()
  const [asking, setAsking] = useState(null) // the contact form, prefilled
  const main = useRef(null)
  // "Ver carrito" from another page of the website lands here with ?carrito=1.
  useEffect(() => {
    if (!data || params.get('carrito') == null) return
    openCart()
    setParams((prev) => { const next = new URLSearchParams(prev); next.delete('carrito'); return next }, { replace: true })
  }, [data, params, setParams])
  const toGrid = useCallback(() => main.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), [])
  const ask = useCallback((product) => setAsking(product ? t('site.contact.prefill', { service: product }) : t('site.contact.prefill', { service: t('shop.nav') })), [t])

  if (data && data.on === false) return <Navigate to={homePath(lang)} replace />
  const products = data?.products || []
  return (
    <div className="shoppage">
      <section className="scontainer shopmain" ref={main} data-tone="light" aria-label={t('shop.nav')}>
        {data ? <ShopCatalog products={products} onAsk={ask} actions={<ShopIcons />} /> : <div className="shopempty"><span className="sspin" aria-hidden="true" /></div>}
        <ShopQuiet />
      </section>
      <CartDrawer products={products} onBrowse={toGrid} checkout={(props) => <ShopCheckout {...props} />} />
      <WishDrawer onBrowse={toGrid} />
      {asking && (
        <SiteDialog photo={{ src: BIG.nose.small, w: 800, h: 1067 }} alt={t('site.alt.nose')} position={BIG.nose.position} labelledBy="ssheet2-title" onClose={() => setAsking(null)}>
          <div className="ssheet2__body"><ContactForm titleId="ssheet2-title" service="shop" prefill={asking} /></div>
        </SiteDialog>
      )}
    </div>
  )
}
