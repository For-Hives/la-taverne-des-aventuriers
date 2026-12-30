/** Ce qui distingue deux versions d'une fiche, montré avec les mots autour : c'est à ça qu'on reconnaît la bonne. */

export type Changement = {
	apres: string
	/** combien d'autres textes ont changé, qu'on ne cite pas */
	autres?: number
	avant: string
	enleve?: boolean
	image?: boolean
	mots: string
}

const IGNORES =
	/^(id|_status|createdAt|updatedAt|globalType|type|format|style|direction|mode|blockType|adresse|url|vu|version|indent|detail|textFormat|textStyle|ordre|epuise)$/

const IMAGE = /^(affiche|image|plan|seoImage)$/
const euros = (n: number) => `${n.toLocaleString('fr-FR', { minimumFractionDigits: n % 1 ? 2 : 0 })} €`
/** Un nombre seul ne dit rien : on dit ce qu'il compte. */
function nombre(cle: string, n: number): string {
	if (IMAGE.test(cle)) return `image ${n}`
	if (cle === 'prix') return `Prix : ${euros(n)}`
	if (cle === 'prixGrand') return `Grand prix : ${euros(n)}`
	return cle === 'volume' ? `Contenance : ${n} cl` : String(n)
}

/** Tout ce que dit une version, dans l'ordre. */
export function contenu(v: unknown, sortie: string[] = []): string[] {
	if (Array.isArray(v)) for (const x of v) contenu(x, sortie)
	else if (v && typeof v === 'object') {
		for (const [cle, x] of Object.entries(v))
			if (!IGNORES.test(cle)) {
				if (x === true) sortie.push(`${cle} : oui`)
				else if (typeof x === 'number') sortie.push(nombre(cle, x))
				else contenu(x, sortie)
			}
	} else if ((typeof v === 'string' && v.trim()) || typeof v === 'number') sortie.push(String(v).trim())
	return sortie
}

const lisible = (t: string) => t.length > 1 && !/^\d{4}-\d\d-\d\dT|^\d+$|^image \d+$|^\w+ : oui$/.test(t)
const propre = (t: string) => t.replaceAll('*', '').replace(/\s+/g, ' ')

/** Longueur commune au début, puis à la fin, sans couper un mot. */
function commun(a: string, b: string): [number, number] {
	let debut = 0
	while (debut < Math.min(a.length, b.length) && a[debut] === b[debut]) debut++
	const blanc = (c?: string) => !c || /\s/.test(c)
	while (debut > 0 && !blanc(a[debut - 1]) && !(blanc(a[debut]) && blanc(b[debut]))) debut--
	let fin = 0
	while (fin < Math.min(a.length, b.length) - debut && a.at(-1 - fin) === b.at(-1 - fin)) fin++
	const net = (t: string) => blanc(t[t.length - fin]) || blanc(t[t.length - fin - 1])
	while (fin > 0 && !(net(a) && net(b))) fin--
	return [debut, fin]
}
const couper = (t: string, max: number) => (t.length > max ? `${t.slice(0, max - 1).trimEnd()}…` : t)

/** Le passage de `texte` qui n'est pas dans `autre`, entre quelques mots de contexte. */
function autour(texte: string, autre: string): Changement {
	const [debut, fin] = commun(texte, autre)
	const tete = texte.slice(0, debut)
	const queue = texte.slice(texte.length - fin)
	return {
		apres: fin ? couper(queue, 28) : '',
		avant: tete.length > 28 ? `…${tete.slice(-27).replace(/^\S*\s/, '')}` : tete,
		mots: couper(texte.slice(debut, texte.length - fin).trim(), 70),
	}
}

/** Les images d'une version, qu'on ne retrouve pas dans l'autre. */
export const imagesPerdues = (la: string[], alors: string[]) =>
	la.filter(t => /^image \d+$/.test(t) && !alors.includes(t)).length

/** Au-delà, une ligne de l'historique ne se lit plus d'un coup d'œil : on garde les plus longs, ceux qu'on reconnaît. */
const MONTRES = 3

/** Ce que `la` dit de nouveau par rapport à `avant` ; à défaut, ce qu'elle ne dit plus. */
export function changements(la: string[], avant: string[]): Changement[] {
	const neufs = la.filter(t => !avant.includes(t))
	const partis = avant.filter(t => !la.includes(t))
	const proche = (t: string, parmi: string[]) =>
		parmi
			.filter(lisible)
			.map(p => ({ n: commun(t, p).reduce((x, y) => x + y), p }))
			.sort((x, y) => y.n - x.n)
			.find(({ n }) => n > 0)?.p ?? ''
	const montres = neufs.filter(lisible)
	const longs = [...montres].sort((x, y) => y.length - x.length).slice(0, MONTRES)
	const dits = montres
		.filter(t => longs.includes(t))
		.map((neuf): Changement => {
			const ancien = proche(neuf, partis)
			const ajoute = autour(propre(neuf), propre(ancien))
			return ajoute.mots ? ajoute : { ...autour(propre(ancien), propre(neuf)), enleve: true }
		})
	const autres = montres.length - dits.length
	if (dits.length) return autres ? [...dits.slice(0, -1), { ...dits[dits.length - 1], autres }] : dits
	const parti = partis.find(lisible)
	if (parti) return [{ apres: '', avant: '', enleve: true, mots: couper(propre(parti), 70) }]
	if ([...neufs, ...partis].some(t => /^image \d+$/.test(t)))
		return [{ apres: '', avant: '', enleve: !neufs.length, image: true, mots: '' }]
	return neufs.length || partis.length || la.join('|') !== avant.join('|') ? [{ apres: '', avant: '', mots: '' }] : []
}
