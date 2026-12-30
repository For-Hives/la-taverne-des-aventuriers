import { JOURS, type Jour } from '../payload/rayons'
import { direHeure } from '../utils/heure'

/** Ouvert ou fermé, à l'heure de Nantes, en tenant compte des jours exceptionnels et des fermetures après minuit. */

export type Plage = { a?: string | null; de?: string | null; ouvert?: boolean | null }
export type Exception = Plage & { au?: string | null; du: string; motif: string }
export type Semaine = Partial<Record<Jour, Plage | null>>
export type Horaires = { exceptions?: Exception[] | null; horaires?: Semaine | null }

const JOUR_MS = 86_400_000
/** Le jour à Nantes : « 2026-12-30 ». */
export const jourDe = (d: Date | string): string =>
	new Date(d).toLocaleDateString('en-CA', {
		day: '2-digit',
		month: '2-digit',
		timeZone: 'Europe/Paris',
		year: 'numeric',
	})
/** Le même jour décalé de n jours ; midi UTC, pour qu'un changement d'heure ne fasse jamais glisser la date. */
export const decaler = (jour: string, n: number): string =>
	new Date(Date.parse(`${jour}T12:00:00Z`) + n * JOUR_MS).toISOString().slice(0, 10)
export const nomDuJour = (jour: string): Jour => JOURS[(new Date(`${jour}T12:00:00Z`).getUTCDay() + 6) % 7]
const minutes = (h: string) => Number(h.slice(0, 2)) * 60 + Number(h.slice(3, 5))

export function plageDu(jour: string, { exceptions, horaires }: Horaires): Plage & { motif?: string } {
	// « ouvert ce soir » au milieu des congés : la plus courte des deux dit vrai ; à égalité, la dernière écrite
	const duree = (e: Exception) => Date.parse(jourDe(e.au ?? e.du)) - Date.parse(jourDe(e.du))
	const [exception] = (exceptions ?? [])
		.filter(e => jour >= jourDe(e.du) && jour <= jourDe(e.au ?? e.du))
		.reverse()
		.sort((a, b) => duree(a) - duree(b))
	return exception ?? horaires?.[nomDuJour(jour)] ?? { ouvert: false }
}
const bornes = (p: Plage): [number, number] | null => {
	if (!p.ouvert || !p.de || !p.a) return null
	const [de, a] = [minutes(p.de), minutes(p.a)]
	return [de, a > de ? a : a + 1440]
}

/** Une soirée annoncée quand la taverne est fermée : ce qu'il faut en dire, ou rien. */
export function horsHoraires(jour: string, heure: string | null, h: Horaires): string | null {
	const plage = plageDu(jour, h)
	const b = bornes(plage)
	if (!b) {
		const date = new Date(`${jour}T12:00:00Z`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })
		return plage.motif
			? `La taverne est fermée le ${date} (${plage.motif}).`
			: `Le ${nomDuJour(jour)}, la taverne est fermée.`
	}
	if (!heure) return null
	const m = minutes(heure)
	return [m, m + 1440].some(x => x >= b[0] && x <= b[1])
		? null
		: `À ${direHeure(heure)}, la taverne n’est pas ouverte : ce jour-là, c’est de ${direPlage(plage)}.`
}

export type Etat = {
	/** l'heure de fermeture si c'est ouvert */
	ferme?: string
	motif?: string
	ouvert: boolean
	/** la prochaine ouverture si c'est fermé */
	prochaine?: { heure: string; jour: string; quand: string }
}

export function etatDe(h: Horaires, maintenant: Date): Etat {
	const aujourdhui = jourDe(maintenant)
	const heure = maintenant.toLocaleTimeString('fr-FR', {
		hour: '2-digit',
		hourCycle: 'h23',
		minute: '2-digit',
		timeZone: 'Europe/Paris',
	})
	const ici = minutes(heure)
	// la soirée d'hier court peut-être encore, après minuit
	for (const [jour, m] of [
		[decaler(aujourdhui, -1), ici + 1440],
		[aujourdhui, ici],
	] as const) {
		const plage = plageDu(jour, h)
		const b = bornes(plage)
		if (b && m >= b[0] && m < b[1]) return { ferme: plage.a ?? undefined, ouvert: true }
	}
	const motif = plageDu(aujourdhui, h).motif
	for (let n = 0; n < 60; n++) {
		const jour = decaler(aujourdhui, n)
		const plage = plageDu(jour, h)
		const b = bornes(plage)
		if (!b || !plage.de || (n === 0 && ici >= b[0])) continue
		const quand =
			n === 0
				? 'aujourd’hui'
				: n === 1
					? 'demain'
					: n < 7
						? nomDuJour(jour)
						: new Date(`${jour}T12:00:00Z`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })
		return { motif, ouvert: false, prochaine: { heure: plage.de, jour, quand } }
	}
	return { motif, ouvert: false }
}

export const direPlage = (p?: Plage | null): string =>
	p?.ouvert && p.de && p.a ? `${direHeure(p.de)} à ${direHeure(p.a)}` : 'Fermé'

/** Les sept jours, avec ceux qui se suivent et se ressemblent côte à côte dans l'ordre de la semaine. */
export const semaine = (h: Horaires, maintenant: Date) => {
	const aujourdhui = jourDe(maintenant)
	const lundi = decaler(aujourdhui, -JOURS.indexOf(nomDuJour(aujourdhui)))
	return JOURS.map((jour, i) => {
		const date = decaler(lundi, i)
		// un jour déjà passé montre l'horaire habituel : c'est celui de la semaine prochaine qui intéresse
		const plage = date < aujourdhui ? (h.horaires?.[jour] ?? { ouvert: false }) : plageDu(date, h)
		return { aujourdhui: date === aujourdhui, jour, motif: (plage as Exception).motif, plage }
	})
}
