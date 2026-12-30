/**
 * Combien de mots de passe faux on accepte de la même adresse : dix en dix minutes, puis il faut attendre. Gardé en
 * mémoire : le site tourne dans un seul conteneur, et un redémarrage remet simplement les compteurs à zéro.
 */
const MAX = 10
const FENETRE = 10 * 60_000
const rates = new Map<string, number[]>()

const recents = (adresse: string, maintenant: number) =>
	(rates.get(adresse) ?? []).filter(t => maintenant - t < FENETRE)

export const tropDEssais = (adresse: string, maintenant = Date.now()): boolean =>
	recents(adresse, maintenant).length >= MAX

/** À compter AVANT de vérifier : deux cents essais envoyés d'un coup ne passent pas entre les gouttes. */
export function noterEssai(adresse: string, maintenant = Date.now()): void {
	if (rates.size > 5000)
		for (const [a, essais] of rates) if (essais.every(t => maintenant - t >= FENETRE)) rates.delete(a)
	rates.set(adresse, [...recents(adresse, maintenant), maintenant])
}
export const oublierEssais = (adresse: string): void => {
	rates.delete(adresse)
}
