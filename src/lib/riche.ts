import { convertLexicalToHTML } from '@payloadcms/richtext-lexical/html'
import { lierHeures } from './lettres'
import { type Noeud, texteDe } from './texte'

/** Les textes de l'éditeur, découpés en blocs prêts à poser dans la page. */

export type TexteRiche = { root: { children: { type: unknown; version: number }[] } } | null | undefined
export type Bloc =
	| { html: string; titre?: boolean; type: 'texte' }
	/** une adresse YouTube seule sur sa ligne devient une vidéo */
	| { id: string; type: 'video' }

const EMOJI = /(?:\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier}|\u200D\p{Extended_Pictographic})*)+/gu
/** Ce que la police d'encre ne sait pas dessiner : la couleur, la peau, et le « ♂ » d'un mage, qui sortirait tout seul. */
export const auTrait = (emojis: string): string => emojis.replace(/\uFE0F|\p{Emoji_Modifier}|\u200D[♂♀]/gu, '')
const VIDEO =
	/^https?:\/\/(?:www\.|m\.)?(?:youtube\.com\/(?:shorts\/|watch\?v=|embed\/)|youtu\.be\/)([\w-]{11})(?:[?&#]\S*)?$/

/**
 * Émojis isolés, pour les dessiner au trait et à l'encre. Un « ! », un « ? » ou un émoji ne passe jamais seul à la ligne.
 */
export const encrer = (html: string): string =>
	html
		.split(/(<[^>]*>)/)
		.map(part =>
			part.startsWith('<')
				? part
				: lierHeures(part)
						.replace(/ (?=[!?:;»]|\p{Extended_Pictographic})/gu, '\u00A0')
						.replace(/(?<=«) /g, '\u00A0')
						.replace(EMOJI, e => `<span class="emoji" aria-hidden="true">${auTrait(e)}</span>`)
		)
		.join('')

/** Des lignes « • … » tapées à la main deviennent une vraie liste. */
const puces = (html: string): string =>
	html.replace(/^<(p|h\d)([^>]*)>([\s\S]*)<\/\1>$/, (entier, balise: string, attributs: string, dedans: string) => {
		const lignes = dedans.split(/<br\s*\/?>/)
		if (lignes.filter(l => /^\s*•/.test(l)).length < 2) return entier
		const avant = lignes.filter(l => !/^\s*•/.test(l) && l.trim())
		const liste = lignes.filter(l => /^\s*•/.test(l)).map(l => `<li>${l.replace(/^\s*•\s*/, '')}</li>`)
		return `${avant.length ? `<${balise}${attributs}>${avant.join('<br />')}</${balise}>` : ''}<ul>${liste.join('')}</ul>`
	})
/** Un titre en gras au début d'un paragraphe, avec ou sans émoji devant. */
const EN_GRAS = /^<p[^>]*>(?:<span class="emoji"[^>]*>[^<]*<\/span>|[^\p{L}<])*<strong/u

export function blocs(texte: TexteRiche): Bloc[] {
	const noeuds = (texte?.root.children ?? []) as Noeud[]
	return noeuds.flatMap((n): Bloc[] => {
		const brut = texteDe(n).trim()
		const video = VIDEO.exec(brut)
		if (video) return [{ id: video[1], type: 'video' }]
		if (!brut && n.type === 'paragraph') return []
		const data = { root: { ...texte?.root, children: [n] } }
		const html = encrer(puces(convertLexicalToHTML({ data: data as never, disableContainer: true })))
		// un titre, ou un paragraphe qui commence en gras, ouvre un nouvel article
		return [{ html, titre: /^<h\d/.test(html) || EN_GRAS.test(html), type: 'texte' }]
	})
}

/** Le texte nu, pour les descriptions de Google. */
export const enTexte = (texte: TexteRiche): string =>
	((texte?.root.children ?? []) as Noeud[]).map(texteDe).join(' ').replace(/\s+/g, ' ').trim()

/** Chaque bloc qui porte un titre ouvre un article ; les suivants le prolongent. */
export const articles = (liste: Bloc[]): Bloc[][] =>
	liste.reduce<Bloc[][]>((suite, bloc) => {
		if (!suite.length || (bloc.type === 'texte' && bloc.titre)) suite.push([bloc])
		else suite[suite.length - 1].push(bloc)
		return suite
	}, [])

const taille = (liste: Bloc[][]) =>
	liste.flat().reduce((n, b) => n + (b.type === 'video' ? 900 : b.html.replace(/<[^>]*>/g, '').length), 0)
/** Partage les articles entre deux salles, à hauteur à peu près égale. `boutons` : la place qu'ils prennent dans la seconde. */
export function repartir(liste: Bloc[], boutons = 220): [Bloc[], Bloc[]] {
	const suite = articles(liste)
	const ecart = (i: number) => Math.abs(taille(suite.slice(0, i)) - taille(suite.slice(i)) - boutons)
	const coupes = suite.map((_, i) => i + 1)
	const coupe = coupes.reduce((m, i) => (ecart(i) < ecart(m) ? i : m), 1)
	return [suite.slice(0, coupe).flat(), suite.slice(coupe).flat()]
}
