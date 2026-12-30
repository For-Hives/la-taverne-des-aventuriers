import { jourDe } from './horaires'

/** L'agenda, à l'heure de Nantes. Une soirée du jour compte jusqu'à minuit ; un programme vaut tout son mois. */

type Datee = { aLaUne?: boolean; autreDate?: string | null; date: string; genre?: string | null; heure?: string | null }
export type Agenda<T> = {
	/** les soirées à venir, de la plus proche à la plus lointaine */
	aVenir: T[]
	passees: T[]
	/** le programme du mois en cours, ou celui du mois prochain s'il est déjà publié */
	programme: T | null
	/** la soirée mise en avant dans l'admin, tant qu'elle n'est pas passée */
	une: T | null
}

export function agenda<T extends Datee>(evenements: T[], maintenant: Date): Agenda<T> {
	const aujourdhui = jourDe(maintenant)
	const mois = aujourdhui.slice(0, 7)
	const quand = (e: T) => `${jourDe(e.date)} ${e.heure ?? ''}`
	const range = evenements
		.map(e => ({ e, jour: jourDe(e.date) }))
		.sort((a, b) => quand(a.e).localeCompare(quand(b.e), 'fr'))
	const programmes = range.filter(({ e, jour }) => e.genre === 'programme' && jour.slice(0, 7) >= mois)
	// jouée deux soirs, une soirée n'est passée qu'après le second
	const fini = (e: T) => jourDe(e.autreDate && e.autreDate > e.date ? e.autreDate : e.date)
	const aVenir = range.filter(({ e }) => e.genre !== 'programme' && fini(e) >= aujourdhui).map(({ e }) => e)
	const programme = programmes[0]?.e ?? null
	const actuels = new Set<T>([...aVenir, ...programmes.map(p => p.e)])
	return {
		aVenir,
		passees: range
			.map(({ e }) => e)
			.filter(e => !actuels.has(e))
			.reverse(),
		programme,
		une: aVenir.find(e => e.aLaUne) ?? null,
	}
}

/** Un morceau de date à l'heure de Nantes, quel que soit le fuseau du serveur. */
export const direDate = (date: string, options: Intl.DateTimeFormatOptions): string =>
	new Date(date)
		.toLocaleDateString('fr-FR', { timeZone: 'Europe/Paris', ...options })
		// « 1er mars », le seul jour qui s'écrive ainsi
		.replace(/(^|\s)1 (?=\p{L})/u, '$11er ')
export const dateLongue = (date: string): string =>
	direDate(date, { day: 'numeric', month: 'long', weekday: 'long', year: 'numeric' })

/** L'instant du début, pour les moteurs et les calendriers : « 2026-12-21T19:30:00+01:00 », ou le jour seul. */
export function debutDe({ date, heure }: { date: string; heure?: string | null }): string {
	const jour = jourDe(date)
	if (!heure) return jour
	const decalage = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Paris', timeZoneName: 'longOffset' })
		.formatToParts(new Date(`${jour}T${heure}:00Z`))
		.find(p => p.type === 'timeZoneName')
		?.value.replace('GMT', '')
	return `${jour}T${heure}:00${decalage || '+00:00'}`
}

/** La fin, si on la connaît : après minuit, c'est le lendemain. */
export function finDe({ date, fin, heure }: { date: string; fin?: string | null; heure?: string | null }): string {
	const lendemain = new Date(new Date(date).getTime() + 864e5).toISOString()
	return debutDe({ date: (fin ?? '') <= (heure ?? '') ? lendemain : date, heure: fin })
}

const MOIS = 'janvier|f[ée]vrier|mars|avril|mai|juin|juillet|ao[ûu]t|septembre|octobre|novembre|d[ée]cembre'
const DATE_FINALE = new RegExp(`[\\s_-]*\\(?\\s*(?:${MOIS})\\s*(?:20\\d\\d)?\\s*\\)?\\s*$`, 'iu')
/** « Mini-Dungeon-Quizz-Novembre2026 » → « Mini-Dungeon-Quizz » : la date est déjà écrite à côté. */
export const sansDate = (titre: string): string => titre.replace(DATE_FINALE, '').trim() || titre

/** Le titre d'une soirée refaite à une autre date : l'ancien mois s'en va, ou devient le nouveau (« Programmation Janvier 2027 »). */
export const titrePour = (titre: string, date: Date): string => {
	const mois = date.toLocaleDateString('fr-FR', { month: 'long', timeZone: 'Europe/Paris' })
	const nouveau = `${mois[0].toUpperCase()}${mois.slice(1)} ${date.toLocaleDateString('fr-FR', { timeZone: 'Europe/Paris', year: 'numeric' })}`
	return sansDate(titre).replace(new RegExp(`(?<!\\p{L})(?:${MOIS})\\s*20\\d\\d`, 'iu'), nouveau)
}

const echapper = (t: string) => t.replace(/([\\;,])/g, '\\$1').replace(/\r?\n/g, '\\n')
/** Une ligne de calendrier fait 75 octets au plus ; la suite commence par une espace. */
function plier(ligne: string): string {
	const lignes: string[] = []
	let courante = ''
	for (const c of ligne) {
		if (Buffer.byteLength(courante + c) > (lignes.length ? 74 : 75)) {
			lignes.push(courante)
			courante = ''
		}
		courante += c
	}
	return [...lignes, courante].join('\r\n ')
}

/** Le fichier qui ajoute la soirée au calendrier du téléphone. Sans heure de fin connue, elle dure trois heures. */
export function calendrier(s: {
	autreDate?: string | null
	date: string
	fin?: string | null
	heure?: string | null
	id: number | string
	lieu: string
	lien: string
	resume: string
	titre: string
}): string {
	const utc = (d: Date) => `${d.toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`
	const jours = [s.date, ...(s.autreDate ? [s.autreDate] : [])].flatMap((date, i) => {
		const debut = debutDe({ ...s, date })
		const quand = s.heure
			? [`DTSTART:${utc(new Date(debut))}`, s.fin ? `DTEND:${utc(new Date(finDe({ ...s, date })))}` : 'DURATION:PT3H']
			: [`DTSTART;VALUE=DATE:${debut.replace(/-/g, '')}`]
		return [
			'BEGIN:VEVENT',
			`UID:soiree-${s.id}${i ? '-2' : ''}@latavernedesaventuriers.fr`,
			`DTSTAMP:${utc(new Date(`${jourDe(s.date)}T00:00:00Z`))}`,
			...quand,
			`SUMMARY:${echapper(s.titre)}`,
			`LOCATION:${echapper(s.lieu)}`,
			`DESCRIPTION:${echapper(`${s.resume}\n\n${s.lien}`.trim())}`,
			`URL:${s.lien}`,
			'END:VEVENT',
		]
	})
	return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//La Taverne des Aventuriers//FR', ...jours, 'END:VCALENDAR', '']
		.map(plier)
		.join('\r\n')
}
