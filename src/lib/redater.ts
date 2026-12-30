import { jourDe } from './horaires'
import type { TexteRiche } from './riche'

/**
 * Le texte d'une soirée répète sa date et son heure (« Date : Vendredi 18 Décembre 2026 »). Quand on refait la soirée, ou
 * qu'on change le jour, ces lignes mentent : on les réécrit, ou on prévient.
 */

const JOURS = 'lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche'
const MOIS = [
	['janvier'],
	['février', 'fevrier'],
	['mars'],
	['avril'],
	['mai'],
	['juin'],
	['juillet'],
	['août', 'aout'],
	['septembre'],
	['octobre'],
	['novembre'],
	['décembre', 'decembre'],
]
const DATE = new RegExp(
	`(?<![\\p{L}\\d])(?:(${JOURS})(\\s+))?(\\d{1,2})(er)?(\\s+)(${MOIS.flat().join('|')})(?!\\p{L})(?:(\\s+)(20\\d\\d))?`,
	'giu'
)
/** « Rendez-vous samedi », mais ni « le samedi », ni « du mardi au jeudi », ni « avant jeudi » : ceux-là parlent d'autre chose. */
const JOUR_SEUL = new RegExp(
	`(?<!\\p{L})(?<!(?:le|du|au|les|chaque|tous les|dès|et|ou|à|avant|après|depuis)\\s+)(${JOURS})(?!\\p{L})(?!\\s+(?:au|et|ou|\\d))`,
	'giu'
)
const HEURE = /(?<!\d)(\d{1,2})\s*(?:h|:)\s*(\d\d)?(?!\d|\p{L})/giu

const paris = (d: Date, o: Intl.DateTimeFormatOptions) =>
	d.toLocaleDateString('fr-FR', { timeZone: 'Europe/Paris', ...o })
const jourEtMois = (d: Date) => [Number(paris(d, { day: 'numeric' })), Number(paris(d, { month: 'numeric' })) - 1]
const commeLui = (modele: string, mot: string) =>
	modele[0] === modele[0].toUpperCase() ? `${mot[0].toUpperCase()}${mot.slice(1)}` : mot
const rangDuMois = (nom: string) => MOIS.findIndex(m => m.includes(nom.toLowerCase()))

/** « Lundi 21 Decembre 2026 » → « Vendredi 8 Janvier 2027 », seulement là où c'est bien l'ancienne date qui est écrite. */
export function redater(texte: string, ancienne: Date, nouvelle: Date): string {
	const [j, m] = jourEtMois(ancienne)
	return texte.replace(DATE, (tout, semaine, e1, jour, _er, e2, mois, e3, annee) => {
		if (Number(jour) !== j || rangDuMois(mois) !== m) return tout
		const [nj, nm] = jourEtMois(nouvelle)
		return [
			semaine ? commeLui(semaine, paris(nouvelle, { weekday: 'long' })) + e1 : '',
			nj === 1 ? '1er' : nj,
			e2,
			commeLui(mois, MOIS[nm][0]),
			annee ? e3 + paris(nouvelle, { year: 'numeric' }) : '',
		].join('')
	})
}

type Noeud = { children?: Noeud[]; text?: string }
/** La même chose dans tout un texte de l'éditeur, mise en forme gardée. */
export function redaterTexte<T extends TexteRiche>(texte: T, ancienne: Date, nouvelle: Date): T {
	const refaire = (n: Noeud): Noeud => ({
		...n,
		...(n.text === undefined ? {} : { text: redater(n.text, ancienne, nouvelle) }),
		...(n.children ? { children: n.children.map(refaire) } : {}),
	})
	return texte ? ({ ...texte, root: refaire(texte.root as Noeud) } as T) : texte
}

/**
 * Les dates et heures écrites dans le texte qui ne sont pas celles de la fiche. Une date plus lointaine peut être voulue
 * (« fermé le 24 ») ; une date déjà passée au soir de la fête, jamais. Un programme (`mois`) cite tous les soirs du sien.
 */
export function enDesaccord(
	texte: string,
	{
		autreDate,
		date,
		heure,
		mois,
	}: { autreDate?: string | null; date?: string | null; heure?: string | null; mois?: boolean }
): string[] {
	const trouvees: string[] = []
	if (date && mois) {
		const voulu = jourDe(new Date(date)).slice(0, 7)
		const ecrites = [...texte.matchAll(DATE)].map(d => ({ jour: jourEcrit(d, `${voulu}-15`), mots: d[0].trim() }))
		return [...new Set(ecrites.filter(e => e.jour.slice(0, 7) < voulu).map(e => e.mots))]
	}
	if (date) {
		const voulues = [date, ...(autreDate ? [autreDate] : [])].map(d => jourDe(new Date(d))).sort()
		const ecrites = [...texte.matchAll(DATE)].map(d => ({ jour: jourEcrit(d, voulues[0]), mots: d[0].trim() }))
		const aucune = !ecrites.some(e => voulues.includes(e.jour))
		trouvees.push(...ecrites.filter(e => !voulues.includes(e.jour) && (aucune || e.jour < voulues[0])).map(e => e.mots))
		const semaine = voulues.map(j => paris(new Date(`${j}T12:00:00Z`), { weekday: 'long' }))
		trouvees.push(...[...texte.matchAll(JOUR_SEUL)].map(j => j[1]).filter(j => !semaine.includes(j.toLowerCase())))
	}
	if (heure && /^\d\d:\d\d$/.test(heure)) {
		const heures = [...texte.matchAll(HEURE)]
		const ecrites = heures.map(h => `${h[1].padStart(2, '0')}:${h[2] ?? '00'}`)
		if (!ecrites.includes(heure)) trouvees.push(...heures.map(h => h[0].trim()))
	}
	return [...new Set(trouvees)]
}

/** « 17 décembre » → « 2026-12-17 » : sans année, la plus proche du jour de la soirée. */
function jourEcrit([, , , j, , , mois, , annee]: RegExpExecArray, proche: string): string {
	const suite = `${String(rangDuMois(mois) + 1).padStart(2, '0')}-${j.padStart(2, '0')}`
	if (annee) return `${annee}-${suite}`
	const an = Number(proche.slice(0, 4))
	const ecart = (jour: string) => Math.abs(new Date(jour).getTime() - new Date(proche).getTime())
	return [an, an - 1, an + 1].map(a => `${a}-${suite}`).sort((a, b) => ecart(a) - ecart(b))[0]
}
