/**
 * Les lettres rouges des titres, comme sur le site d'origine : *L*a *T*averne. Un titre où rien n'est marqué met toutes
 * ses capitales en rouge. Une étoile de renvoi (« jeu de rôle* ») n'ouvre rien et reste visible.
 */
const MARQUE =
	/(?:(?<![\p{L}\p{N}])|(?<=[\p{L}\p{N}])(?=\*\*?[\p{L}\p{N}]))(\*\*?)([^\s*<>](?:[^*<>\n]*?[^\s*<>])?)\1/gu

/** « 19 h 30 » tient sur une ligne. */
export const lierHeures = (texte: string): string =>
	texte.replace(/(\d) h\b(?: (\d\d)\b)?/g, (_, h, min) => `${h}\u00A0h${min ? `\u00A0${min}` : ''}`)

/**
 * Ce qui ne doit jamais se séparer à la ligne : un mot et le « ? » qui le suit, un court mot composé (« Sommes-nous »),
 * une heure.
 */
export const lier = (texte: string): string =>
	lierHeures(texte)
		.replace(/ (?=[!?:;»])/g, '\u00A0')
		.replace(/(?<![\p{L}-])(\p{L}{1,7}-)(?=\p{L}{1,5}(?![\p{L}-]))/gu, '$1\u2060')

export type Morceau = { rouge: boolean; texte: string }

function couper(texte: string, regle: RegExp, prise: number): Morceau[] {
	const morceaux: Morceau[] = []
	let fin = 0
	for (const m of texte.matchAll(regle)) {
		if (m.index > fin) morceaux.push({ rouge: false, texte: texte.slice(fin, m.index) })
		morceaux.push({ rouge: true, texte: m[prise] })
		fin = m.index + m[0].length
	}
	if (fin < texte.length) morceaux.push({ rouge: false, texte: texte.slice(fin) })
	return morceaux
}

/** Ce qu'une étoile a mis en rouge, et rien d'autre. */
export const marquees = (texte?: string | null): Morceau[] => couper(lier(texte ?? ''), MARQUE, 2)
/** Pour un titre : ses lettres marquées, ou à défaut toutes ses capitales. */
export const lettres = (texte?: string | null): Morceau[] => {
	const m = marquees(texte)
	return m.some(x => x.rouge) ? m : couper(lier(texte ?? ''), /\p{Lu}/gu, 0)
}
/** Sans étoile, pour Google, un partage ou un lecteur d'écran. */
export const sansEtoiles = (texte?: string | null): string => (texte ?? '').replace(MARQUE, '$2').trim()
/** Une phrase entière au plus près de `max` caractères, sans couper un mot. */
export const abreger = (texte: string, max = 155): string => {
	const t = texte.replace(/\s+/g, ' ').trim()
	if (t.length <= max) return t
	const coupe = t.slice(0, max - 1)
	return `${coupe.slice(0, Math.max(coupe.lastIndexOf(' '), max / 2)).replace(/[\s,;:–-]+$/, '')}…`
}

/** Le nom entier avec la fin la plus complète qui tient ; on ne coupe le nom que si même la plus courte déborde. */
export const avecFin = (nom: string, fins: string[], max = 62): string => {
	const net = nom.replace(/[\s!.…:,-]+$/, '')
	const fin = fins.find(f => net.length + f.length <= max) ?? fins.at(-1) ?? ''
	return `${abreger(net, max - fin.length)}${fin}`
}
