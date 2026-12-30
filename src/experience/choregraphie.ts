import { getProject, type ISheetObject } from '@theatre/core'

/**
 * La mise en scène tient dans deux séquences Theatre.js : `ouverture` (l'encre qui gagne le papier, dans le temps) et
 * `voyage` (ce que montre la carte, commandé par le défilement). La vue ne fait que glisser et s'approcher un peu :
 * jamais de rotation. Les autres pages ont chacune leur lieu (LIEUX) : la même carte y glisse quand on change de page.
 * Pour régler l'accueil à la main : `bun run dev`, puis `/?studio` (éditeur chargé en développement seulement).
 */

export const DUREE_ENCRE = 9

/** Étape de la page → plage de la séquence parcourue pendant que la section défile. */
export const ETAPES = {
	accueil: [0, 2],
	histoire: [8, 10],
	pied: [16, 17],
	quetes: [3, 7],
	reservation: [12, 14],
} as const satisfies Record<string, readonly [number, number]>

const CLES = ['x', 'y', 'zoom', 'gauche', 'haut'] as const
export type Vue = Record<(typeof CLES)[number], number>

/** Point de la carte visé (en pixels du dessin), zoom, où ce point se place dans l'écran (0 à 1). */
type Piste = Record<number, readonly [number, number, number, number, number]>

// Entre 2 et 3, la carte descend à la vitesse de la page : le titre des quêtes est comme écrit dans sa clairière.
const PAYSAGE: Piste = {
	0: [692, 604, 1.24, 0.76, 0.6],
	2: [740, 640, 1.24, 0.74, 0.5],
	3: [780, 1274, 1.24, 0.5, 0.5],
	7: [800, 1400, 1.24, 0.5, 0.5],
	8: [820, 1560, 1.24, 0.5, 0.5],
	10: [820, 1640, 1.24, 0.5, 0.5],
	12: [760, 1990, 1.24, 0.5, 0.5],
	14: [760, 2060, 1.24, 0.5, 0.5],
	16: [762, 2316, 1.24, 0.5, 0.36],
}

const PORTRAIT: Piste = {
	0: [700, 600, 1, 0.5, 0.72],
	2: [750, 640, 1, 0.5, 0.6],
	3: [820, 1290, 1, 0.5, 0.5],
	7: [900, 1420, 1, 0.5, 0.5],
	8: [1120, 1600, 1, 0.5, 0.4],
	10: [1080, 1690, 1, 0.5, 0.4],
	12: [760, 2020, 1, 0.5, 0.42],
	14: [770, 2100, 1, 0.5, 0.42],
	16: [772, 2306, 1.12, 0.5, 0.33],
}

type Lieu = Record<'paysage' | 'portrait', readonly [Piste[number], Piste[number]]>
/** Un repère du dessin, à droite du titre sur un écran large, dessous sur un téléphone ; puis la vue descend un peu. */
const autour = (
	x: number,
	y: number,
	zoom = 1.5,
	fin: readonly [number, number] = [x - 260, y + 200],
	/** la hauteur du repère dans l'écran, sur un téléphone puis sur un écran large */
	haut = 0.7,
	hautLarge = 0.52
): Lieu => ({
	paysage: [
		[x, y, zoom, 0.75, hautLarge],
		[fin[0], fin[1], 1.3, 0.5, 0.5],
	],
	portrait: [
		[x, y, 1.15, 0.5, haut],
		[fin[0], fin[1], 1.05, 0.5, 0.5],
	],
})
/** Où la carte s'arrête pour chaque page : au début, puis à la fin de sa lecture. */
export const LIEUX = {
	battle: autour(365, 1690, 1.5, [420, 1800]),
	carte: autour(692, 604, 1.75, [740, 900], 0.55),
	contact: autour(762, 2292, 1.4, [762, 2350], 0.5, 0.45),
	evenement: autour(1060, 1290, 1.4, [860, 1420]),
	evenements: autour(1164, 1120, 1.45, [860, 1400]),
	foret: autour(1240, 2090, 1.4, [1100, 2160]),
	ludotheque: autour(927, 1960, 1.6, [800, 2060]),
	montagne: autour(1440, 600, 1.4, [1180, 700]),
	// plus haut que les autres : au-dessus de la salle, le petit dragon reste sur sa montagne
	'qui-sommes-nous': autour(1224, 1610, 1.45, [980, 1860], 0.56),
	reservation: autour(575, 1965, 1.5, [700, 2110], 0.56),
} as const satisfies Record<string, Lieu>
export type NomDeLieu = keyof typeof LIEUX

/** Un point du voyage : une position de la séquence de l'accueil, ou le début (0) et la fin (1) d'un lieu. */
export type Etape = { position: number } | { lieu: NomDeLieu; part: number }
export const melanger = (a: Vue, b: Vue, t: number): Vue =>
	Object.fromEntries(CLES.map(c => [c, a[c] + (b[c] - a[c]) * t])) as Vue

let numero = 0

/** Tangentes monotones (Fritsch-Carlson) : la vue passe par chaque clé sans s'y arrêter et sans la dépasser. */
function tracer(cles: Record<number, number>) {
	const t = Object.keys(cles)
		.map(Number)
		.sort((a, b) => a - b)
	const v = t.map(k => cles[k])
	const pente = t.slice(1).map((k, i) => (v[i + 1] - v[i]) / (k - t[i]))
	const m = t.map((_, i) => {
		const [a, b] = [pente[i - 1], pente[i]]
		if (a === undefined || b === undefined || a * b <= 0) return 0
		return (2 * a * b) / (a + b)
	})
	const tiers = (i: number, k: number) => (pente[i] ? m[k] / pente[i] / 3 : 0)
	return {
		keyframes: t.map((position, i) => ({
			connectedRight: true,
			handles: [2 / 3, i ? 1 - tiers(i - 1, i) : 1, 1 / 3, i < t.length - 1 ? tiers(i, i) : 0],
			id: `c${numero++}`,
			position,
			type: 'bezier',
			value: v[i],
		})),
		type: 'BasicKeyframedTrack',
	}
}

function feuille(objet: string, length: number, pistes: Record<string, Record<number, number>>) {
	const trackData: Record<string, unknown> = {}
	const trackIdByPropPath: Record<string, string> = {}
	for (const [nom, cles] of Object.entries(pistes)) {
		const id = `p${numero++}`
		trackData[id] = tracer(cles)
		trackIdByPropPath[JSON.stringify([nom])] = id
	}
	return {
		sequence: {
			length,
			subUnitsPerUnit: 30,
			tracksByObject: { [objet]: { trackData, trackIdByPropPath } },
			type: 'PositionalSequence',
		},
		staticOverrides: { byObject: {} },
	}
}

const vueDe = (piste: Piste) =>
	feuille(
		'vue',
		17,
		Object.fromEntries(
			CLES.map((cle, i) => [cle, Object.fromEntries(Object.entries(piste).map(([t, v]) => [t, v[i]]))])
		)
	)

const etat = () => ({
	definitionVersion: '0.4.0',
	revisionHistory: ['carte-4'],
	sheetsById: {
		ouverture: feuille('encre', DUREE_ENCRE, { part: { 0: 0.04, 1.6: 0.22, 9: 1 } }),
		paysage: vueDe(PAYSAGE),
		portrait: vueDe(PORTRAIT),
	},
})

export async function ouvrirChoregraphie() {
	const projet = getProject('La carte', { state: etat() })
	await projet.ready
	const zeros = Object.fromEntries(CLES.map(c => [c, 0])) as Vue
	const vues = (['paysage', 'portrait'] as const).map(nom => {
		const f = projet.sheet(nom)
		return { objet: f.object('vue', zeros) as ISheetObject<Vue>, sequence: f.sequence }
	})
	const ouverture = projet.sheet('ouverture')
	const encre = ouverture.object('encre', { part: 0 })
	return {
		/** Part du dessin déjà encrée, `secondes` après le début. */
		encre(secondes: number) {
			ouverture.sequence.position = Math.min(DUREE_ENCRE, secondes)
			return encre.value.part
		},
		vue(etape: Etape, portrait: boolean): Vue {
			if ('lieu' in etape) {
				const [debut, fin] = LIEUX[etape.lieu][portrait ? 'portrait' : 'paysage'].map(
					v => Object.fromEntries(CLES.map((c, i) => [c, v[i]])) as Vue
				)
				return melanger(debut, fin, etape.part)
			}
			const { objet, sequence } = vues[portrait ? 1 : 0]
			sequence.position = etape.position
			return { ...objet.value }
		},
		/** Mode studio : l'éditeur tient la tête de lecture. */
		vueLibre: (portrait: boolean): Vue => vues[portrait ? 1 : 0].objet.value,
	}
}
