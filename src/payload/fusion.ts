/**
 * Deux personnes changent la même fiche : l'une écrit dans le formulaire pendant que l'autre compte un point ou annonce
 * une fermeture depuis l'accueil. Un formulaire renvoie toute la fiche, y compris ce qu'il n'a pas touché. On compare donc
 * ce qu'il avait reçu (`vu`), ce qu'il renvoie et ce qui est en base : seul ce qu'il a changé est écrit.
 */

type Objet = Record<string, unknown>
const estObjet = (v: unknown): v is Objet => typeof v === 'object' && v !== null && !Array.isArray(v)
/** Un texte mis en forme se remplace en entier : mêler deux versions d'une phrase n'aurait pas de sens. */
const estTexteRiche = (v: unknown) => estObjet(v) && 'root' in v
const estListe = (v: unknown): v is (Objet & { id: unknown })[] =>
	Array.isArray(v) && v.every(x => estObjet(x) && x.id !== undefined)

/** Vide, absent ou `null` : pour qui remplit un formulaire, c'est pareil. */
const net = (v: unknown): unknown => {
	if (Array.isArray(v)) return v.map(net)
	if (!estObjet(v)) return v === '' || v === undefined ? null : v
	const cles = Object.keys(v).sort()
	return Object.fromEntries(cles.map(c => [c, net(v[c])]).filter(([, x]) => x !== null))
}
export const pareil = (a: unknown, b: unknown) => JSON.stringify(net(a)) === JSON.stringify(net(b))

/** Ce que la fusion a rencontré, par chemin : « resume », « bouton.texte ». */
export interface Trace {
	/** changé ailleurs, et pas ici : l'écran montre encore l'ancien */
	ailleurs: Set<string>
	/** changé des deux côtés : ce qu'on envoie l'emporte */
	conflits: Set<string>
	/** écrit ici sur quelque chose qui n'est plus là : on ne sait pas où le ranger */
	perdus: Set<string>
}
export const neuve = (): Trace => ({ ailleurs: new Set(), conflits: new Set(), perdus: new Set() })

const sous = (chemin: string, cle: string) => (chemin ? `${chemin}.${cle}` : cle)
/** Les champs qui ne disent pas la même chose, un par un. */
export function differences(a: unknown, b: unknown, chemin = ''): string[] {
	if (pareil(a, b)) return []
	if (!(estObjet(a) && estObjet(b)) || estTexteRiche(a)) return [chemin]
	return [...new Set([...Object.keys(a), ...Object.keys(b)])].flatMap(c => differences(a[c], b[c], sous(chemin, c)))
}

type Lignes = (Objet & { id: unknown })[]
const ordre = (l: Lignes, commun: Lignes) => l.filter(x => commun.some(y => y.id === x.id)).map(x => x.id)
/** Rangées ailleurs et pas ici : on suit leur ordre, et une ligne ajoutée ici reste derrière celle qu'elle suivait. */
function ranger(lignes: Lignes, enBase: Lignes): Lignes {
	const rangees = enBase.flatMap(x => lignes.find(y => y.id === x.id) ?? [])
	for (const [i, x] of lignes.entries())
		if (!rangees.includes(x)) rangees.splice(i ? rangees.indexOf(lignes[i - 1]) + 1 : 0, 0, x)
	return rangees
}

export function fusionner(vu: unknown, envoye: unknown, enBase: unknown, trace?: Trace, chemin = ''): unknown {
	if (pareil(envoye, vu)) {
		for (const c of differences(enBase, envoye, chemin)) trace?.ailleurs.add(c)
		return enBase
	}
	if (pareil(enBase, vu)) return envoye
	if (pareil(envoye, enBase)) return enBase
	if (estListe(vu ?? []) && estListe(envoye ?? []) && estListe(enBase ?? [])) {
		const [v, e, b] = [vu ?? [], envoye ?? [], enBase ?? []] as Lignes[]
		const de = (l: typeof v, id: unknown) => l.find(x => x.id === id)
		const enlevee = (x: (typeof v)[0]) => Boolean(de(v, x.id)) && !de(b, x.id) && pareil(x, de(v, x.id))
		// une ligne ajoutée ailleurs reste
		const ajoutees = b.filter(x => !de(v, x.id) && !de(e, x.id))
		if (ajoutees.length || e.some(enlevee)) trace?.ailleurs.add(chemin)
		// enlevée ici pendant qu'on la réécrivait ailleurs : elle s'en va, mais on le dit
		if (v.some(x => !de(e, x.id) && de(b, x.id) && !pareil(x, de(b, x.id)))) trace?.conflits.add(chemin)
		const lignes = [
			// une ligne enlevée ailleurs ne revient que si on l'a changée ici
			...e.filter(x => !enlevee(x)).map(x => (de(b, x.id) ? fusionner(de(v, x.id), x, de(b, x.id), trace, chemin) : x)),
			...ajoutees,
		] as Lignes
		if (!pareil(ordre(v, e), ordre(e, v)) || pareil(ordre(v, b), ordre(b, v))) return lignes
		trace?.ailleurs.add(chemin)
		return ranger(lignes, b)
	}
	if (estObjet(envoye) && estObjet(enBase) && !estTexteRiche(envoye)) {
		const avant = estObjet(vu) ? vu : {}
		const cles = new Set([...Object.keys(enBase), ...Object.keys(envoye)])
		return Object.fromEntries(
			[...cles].map(c => [
				c,
				c in envoye ? fusionner(avant[c], envoye[c], enBase[c], trace, sous(chemin, c)) : enBase[c],
			])
		)
	}
	trace?.conflits.add(chemin)
	return envoye
}

export interface Champion {
	[champ: string]: unknown
	nom?: string | null
	points?: number | null
}
/**
 * Un côté du duel. Les points s'ajoutent : corrigés de +2 ici pendant que 5 verres sont servis là, ils montent de 7. Et si
 * un nouveau duel a été lancé entre-temps, le formulaire parlait d'un cocktail qui n'est plus là : la base garde le sien.
 */
export function fusionnerChampion(
	vu: Champion,
	envoye: Champion,
	enBase: Champion,
	trace?: Trace,
	chemin?: string
): Champion {
	if (!pareil(vu.nom, enBase.nom)) {
		if (!pareil(envoye, vu) && !pareil(envoye, enBase)) trace?.perdus.add(chemin ?? '')
		return enBase
	}
	const points = Math.max(0, (enBase.points ?? 0) + (envoye.points ?? 0) - (vu.points ?? 0))
	return {
		...(fusionner(
			{ ...vu, points: null },
			{ ...envoye, points: null },
			{ ...enBase, points: null },
			trace,
			chemin
		) as Champion),
		points,
	}
}
