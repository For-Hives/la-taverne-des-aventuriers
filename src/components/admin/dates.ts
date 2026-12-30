'use client'
import { fr } from 'date-fns/locale/fr'

/**
 * Payload n'apprend le français à ses calendriers qu'après les avoir affichés une première fois : « Fri 8 Jan ». On le leur
 * donne avant, là où react-datepicker range ses langues (registerLocale et setDefaultLocale écrivent au même endroit).
 */
Object.assign(globalThis, { __localeData__: { fr }, __localeId__: 'fr' })
export const Calendriers = () => null
