// Single data-access module used by every screen.
//   • 'demo' mode: sample data in this browser (./demo.js) — used at /demo, and at /app until Supabase is set up.
//   • 'live' mode: Supabase (./live.js) — used at /app once the Supabase keys are configured.
// Both modes produce the same state shape; all actions are async and resolve to { ok, code?, … }.
import { useSyncExternalStore } from 'react'
import * as demo from './demo.js'
import * as live from './live.js'
import { resetPrices } from './prices.js'

export * from './queries.js'
export * from './consents.js'
export const LIVE_CONFIGURED = live.LIVE_CONFIGURED

let state = { mode: null, status: 'idle', session: null }
const listeners = new Set()
const setState = (next) => {
  if (active && next.mode !== active) return // a late update from the mode we just left
  state = next
  listeners.forEach((l) => l())
}

export const getState = () => state
export const subscribe = (l) => { listeners.add(l); return () => listeners.delete(l) }
export const useStore = () => useSyncExternalStore(subscribe, getState)

let active = null
/** Switch the data source. Called by the route layout for /app, /demo and the landing's phone preview. */
export function activate(mode) {
  if (active === mode) return
  active = mode
  if (mode === 'live') live.activate(setState)
  else { resetPrices(); demo.activate(setState, mode === 'preview') }
}

const backend = () => (active === 'live' ? live.actions : demo.actions)
const act = (name) => async (...args) => backend()[name](...args)

export const login = act('login') // demo only: pick a role
export const sendLink = act('sendLink') // live only: email a login link + code
export const verifyCode = act('verifyCode') // live only
export const logout = act('logout') // live, family: keeps the account on this phone; { full: true } signs out
export const resume = act('resume') // live: "Continuar como…" after Salir
export const signInPassword = act('signInPassword') // live: email + optional password
export const setPassword = act('setPassword') // family: create or change the optional password
export const resetDemo = act('resetDemo')
export const bookClass = act('bookClass')
export const bookSingleClass = act('bookSingleClass') // trial / single / extra, paid on its own; 'pack' uses the family's package
export const addPack = act('addPack') // management: a package sold at the club (a charge; paid → the package)
export const saveClassPrices = act('saveClassPrices') // management: Clase muestra, suelta, adicional
// Owner's panel (management only)
export const saveHorseCare = act('saveHorseCare') // daily ration
export const addHealth = act('addHealth') // vet, vaccine, deworming, farrier
export const updateHealth = act('updateHealth')
export const deleteHealth = act('deleteHealth')
export const sellHorse = act('sellHorse')
export const uploadHorsePhoto = act('uploadHorsePhoto')
export const removeHorsePhoto = act('removeHorsePhoto')
export const addOwnHorsePhoto = act('addOwnHorsePhoto') // family: a photo of their own boarded horse
export const setHorsePhotoHidden = act('setHorsePhotoHidden') // management: hide or show a family's photo
export const horsePhotoUrl = (path) => backend().horsePhotoUrl(path) // synchronous: a public link
export const saveEmployee = act('saveEmployee')
export const paySalary = act('paySalary')
export const saveExpense = act('saveExpense')
export const deleteExpense = act('deleteExpense')
export const saveCategory = act('saveCategory')
export const saveModules = act('saveModules') // Nómina / Rentabilidad / Caballos en venta on or off
export const savePromoteDemo = act('savePromoteDemo') // the sign-in screen leads with the demo, or not
export const cancelBooking = act('cancelBooking')
export const markAttendance = act('markAttendance')
export const choosePlan = act('choosePlan')
export const changePlan = act('changePlan') // upgrade now (pay the difference) or downgrade from the next renewal
export const requestBoardingPayment = act('requestBoardingPayment')
export const markPaid = act('markPaid')
export const registerCamp = act('registerCamp')
export const availableRentals = act('availableRentals')
export const assignClassHorse = act('assignClassHorse')
export const bookRental = act('bookRental')
export const createFamily = act('createFamily') // management: family + riders + plan
export const saveFamily = act('saveFamily') // management: edit family, riders and plans
export const setFamilyActive = act('setFamilyActive') // management: block / unblock
export const deleteFamily = act('deleteFamily') // management: remove access, keep history
export const selfSignup = act('selfSignup') // live only: a new family creates its own account
export const uploadReceipt = act('uploadReceipt') // family: transfer receipt (photo or PDF) → "Por revisar"
export const payAtClub = act('payAtClub') // family: "I'll pay at the club" → meta.payAtClub (reminders go on with their own text)
export const saidPaidAtClub = act('saidPaidAtClub') // family: "Ya pagué en el club" → Cobros → Por revisar, reminders stop
export const simulateCardPayment = act('simulateCardPayment') // demo only: a pretend card payment
export const reviewReceipt = act('reviewReceipt') // management: approve or reject with a note
export const receiptUrl = act('receiptUrl') // short-lived link to view a receipt
export const saveSettings = act('saveSettings') // management: bank details for transfers
export const saveSlot = act('saveSlot') // management: create / edit a weekly class, turn it on or off
export const saveInstructor = act('saveInstructor')
export const updateHorses = act('updateHorses')
export const saveHorse = act('saveHorse') // school horses, and boarded horses with their owner family
export const cancelClassDate = act('cancelClassDate') // one date off: bookings return to the plan
export const createClasses = act('createClasses')
export const editClass = act('editClass')
export const cancelClassRange = act('cancelClassRange')
export const copyWeek = act('copyWeek')
export const saveClosedWeekdays = act('saveClosedWeekdays')
export const saveReminderSettings = act('saveReminderSettings')
export const addClosedDates = act('addClosedDates')
export const deleteClosedDate = act('deleteClosedDate')
export const reopenClassDate = act('reopenClassDate')
export const markClassAttended = act('markClassAttended') // "Todos vinieron"
export const markContactMessage = act('markContactMessage') // management: a website message answered / new
// Tienda
export const placeShopOrder = act('placeShopOrder') // family: an order from the app's shop (the charge appears in Pagos)
export const setShopOrderStatus = act('setShopOrderStatus') // management: pedido a FreeRide → listo → entregado, or cancelar
export const saveShopProduct = act('saveShopProduct') // management: product, sizes, prices, photos
export const setShopProductActive = act('setShopProductActive')
export const uploadTeamPhoto = act('uploadTeamPhoto')
export const teamPhotoUrl = (path) => path.startsWith('/') ? path : backend().teamPhotoUrl(path)
export const uploadShopPhoto = act('uploadShopPhoto') // management: one photo (already resized) → its path
export const loadFreCatalog = act('loadFreCatalog') // management: every row of FreeRide's catalog copy (hidden ones too)
export const saveFreSettings = act('saveFreSettings') // management: { factor, discount, hiddenTypes }
export const setFreHidden = act('setFreHidden') // management: show / hide one FreeRide product
export const setFreAudience = act('setFreAudience') // management: who a FreeRide product is for (women · men · kids · all)
export const syncFre = act('syncFre') // management: "Actualizar catálogo" (copy FreeRide's catalog now)
export const sendWishlist = act('sendWishlist') // family: the FreeRide wish list goes to Mara ({ items, note, lang })
export const setWishlistStatus = act('setWishlistStatus') // management: cotizada · cerrada · nueva
export const convertWishlist = act('convertWishlist') // management: the list → an order with her prices + the 50 % charge
// STEP-98: consent forms
export const signConsent = act('signConsent') // family (or management at the club): one document for one rider
export const idPhotoUrl = act('idPhotoUrl') // short-lived link to the signer's ID photo
export const setConsentsRequired = act('setConsentsRequired') // management: no booking without the forms, or not
// STEP-108: management users
export const addAdmin = act('addAdmin') // (email, name)
export const removeAdmin = act('removeAdmin') // (email)
// STEP-103: Documentos
export const saveConsentDoc = act('saveConsentDoc') // management: new document or new version ({ id?, titleEs, bodyEs, titleEn?, bodyEn?, scope, required })
export const setConsentDocActive = act('setConsentDocActive') // management: pause / resume a document
export const uploadClubFile = act('uploadClubFile') // management: (file, { title, category, familyId, horseId, docDate, expiresOn, notes })
export const saveClubFile = act('saveClubFile') // management: (id, meta, file?) — edit details, optionally replace the file
export const deleteClubFile = act('deleteClubFile')
export const clubFileUrl = act('clubFileUrl') // short-lived link to open a file
export const refreshData = act('refreshData') // load everything again (the "Actualizar" icon on Resumen)
