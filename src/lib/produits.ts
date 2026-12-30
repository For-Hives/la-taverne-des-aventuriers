/** « Sang de Chimère ( Bloody Mary ) » → le nom en grand, la précision en petit. */
export function couperNom(brut: string): { nom: string; precision: string } {
	const precisions: string[] = []
	const nom = brut
		.replace(/[([]([^)\]]*)[)\]]/g, (_, p: string) => {
			if (p.trim()) precisions.push(p.trim())
			return ' '
		})
		.replace(/\s(\d+(?:[.,]\d+)?)\s*%/, (_, degre: string) => {
			precisions.push(`${degre.replace('.', ',')} %`)
			return ' '
		})
		.replace(/\s+/g, ' ')
		.trim()
	return { nom: nom || brut.trim(), precision: precisions.join(' · ') }
}

/** 9.5 → « 9,50 € », 18 → « 18 € ». */
export const direPrix = (prix: number): string =>
	`${prix.toLocaleString('fr-FR', { maximumFractionDigits: 2, minimumFractionDigits: Number.isInteger(prix) ? 0 : 2 })} €`

const REPERE = /^\s*(nombre de joueurs|joueurs|âge|accessibilité|durée)\s*:\s*(.+)$/i
/**
 * Un jeu mis en avant : les lignes « Âge : à partir de 10 ans » deviennent des repères, et une première ligne qui ne
 * fait que répéter le nom disparaît.
 */
export function couperJeu(nom: string, brut: string): { reperes: [string, string][]; texte: string } {
	const reperes: [string, string][] = []
	const lignes = brut.split('\n').filter(l => {
		const m = REPERE.exec(l)
		if (m) reperes.push([m[1].replace(/^nombre de /i, '').replace(/^./, c => c.toUpperCase()), m[2].trim()])
		return !m
	})
	const plat = (t: string) => t.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')
	if (plat(lignes[0] ?? '') === plat(nom)) lignes.shift()
	return { reperes, texte: lignes.join('\n').trim() }
}

/** « 950 » pour « 9,50 » : plus du double, moins de la moitié, ou gratuit, se confirme. Sans prix d'avant, plus de 100 €. */
export const etonnant = (n: number, avant?: number | null): boolean =>
	avant ? n > avant * 2 || n < avant / 2 : n > 100
