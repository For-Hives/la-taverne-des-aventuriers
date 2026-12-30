const MOIS = ['janv', 'fevr', 'mars', 'avri', 'mai', 'juin', 'juil', 'aout', 'sept', 'octo', 'nove', 'dece']
/** « janv. », « fév », « décembre » → 1, 2, 12. « jui » peut être deux mois : rien. */
const moisDe = (mot: string): number => {
	const trouves = MOIS.flatMap((m, i) => (m.startsWith(mot.slice(0, 4)) ? [i + 1] : []))
	return mot.length > 2 && trouves.length === 1 ? trouves[0] : 0
}

/**
 * Un jour tapé comme on l'écrit : « 16/1 », « 17.01.2027 », « 18 janvier », « ven. 22 janv. 2027 » → « 2027-01-18 ». Sans
 * année, c'est le prochain à venir. Rien de lisible, ou un 31 février : null.
 */
export function lireJour(texte: string, aujourdhui: string): string | null {
	const t = texte
		.normalize('NFD')
		.replace(/\p{M}/gu, '')
		.toLowerCase()
		.trim()
		.replace(/^[a-z]+\.?\s+(?=\d)/, '')
	const m =
		t.match(/^(\d{1,2})\s*[/.\-\s]\s*(\d{1,2})(?:\s*[/.\-\s]\s*(\d{4}|\d{2}))?$/) ??
		t.match(/^(\d{1,2})(?:er)?\s*([a-z]+)\.?(?:\s+(\d{4}|\d{2}))?$/)
	if (!m) return null
	const mois = /^\d/.test(m[2]) ? Number(m[2]) : moisDe(m[2])
	const dans = (annee: number): string | null => {
		const d = new Date(Date.UTC(annee, mois - 1, Number(m[1]), 12))
		return mois && d.getUTCMonth() === mois - 1 && d.getUTCDate() === Number(m[1]) ? d.toISOString().slice(0, 10) : null
	}
	if (m[3]) return dans(Number(m[3]) + (m[3].length === 2 ? 2000 : 0))
	const annee = Number(aujourdhui.slice(0, 4))
	const jour = dans(annee)
	return jour && jour >= aujourdhui ? jour : dans(annee + 1)
}
