/**
 * PocketBase → Payload (PostgreSQL). Lit la copie faite par exporter-pocketbase.mjs, range chaque fiche dans le nouveau
 * modèle, convertit les textes HTML pour l'éditeur de Payload et reprend les images d'origine.
 *
 *   bun scripts/migration/importer.ts <pocketbase.json> <dossier-images> [--pages]
 *
 * Relançable : une fiche déjà importée (champ caché `ancienId`) n'est ni recréée ni modifiée. Les pages ne sont écrites
 * que si elles sont vides, sauf avec `--pages`.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { convertHTMLToLexical, editorConfigFactory } from '@payloadcms/richtext-lexical'
import { JSDOM } from 'jsdom'
import { type GlobalSlug, getPayload } from 'payload'
import { editeur } from '../../src/payload/champs'
import config from '../../src/payload.config'
import type { Evenement, Media, Produit } from '../../src/payload-types'
import { lireHeure } from '../../src/utils/heure'
import { slugifier } from '../../src/utils/slug'

// biome-ignore lint/suspicious/noExplicitAny: une fiche de l’ancienne base, dont chaque collection a ses propres champs
type Fiche = Record<string, any>
const [, , source, dossier, ...options] = process.argv
if (!source || !dossier) throw new Error('Usage : importer.ts <pocketbase.json> <dossier-images> [--pages]')
const { capture, collections } = JSON.parse(readFileSync(source, 'utf8')) as {
	capture: { base: string }
	collections: Record<string, Fiche[]>
}
mkdirSync(dossier, { recursive: true })

const payload = await getPayload({ config })
const editorConfig = await editorConfigFactory.fromEditor({ config: payload.config, editor: editeur })
const une = (nom: string) => collections[nom][0]

// ── textes ──
const TITRES: Record<string, string> = { H1: 'h2', H4: 'h3', H5: 'h3', H6: 'h3' }
const VIDE = /^[\s\u00a0]*$/

/** Des points écrits en blanc servaient à décaler le texte : on ne les voyait pas. */
const sansPointsBlancs = (document: Document) => {
	for (const e of document.body.querySelectorAll('[style*="255, 255, 255"]'))
		if (/^[.\s\u00a0]*$/.test(e.textContent ?? '')) e.remove()
}

/** Le HTML collé dans l'ancien éditeur, sans ses attributs, ses boîtes vides ni ses paragraphes blancs. */
const nettoyer = (html: string) => {
	const { document } = new JSDOM(html).window
	sansPointsBlancs(document)
	for (const e of [...document.body.querySelectorAll('*')]) {
		for (const a of [...e.attributes]) if (!(e.tagName === 'A' && a.name === 'href')) e.removeAttribute(a.name)
		const nouveau = TITRES[e.tagName]
		if (nouveau) {
			const r = document.createElement(nouveau)
			r.append(...e.childNodes)
			e.replaceWith(r)
		}
	}
	for (const e of [...document.body.querySelectorAll('div, span, section')].reverse()) {
		// un texte posé directement dans une boîte devient un paragraphe
		if (e.tagName === 'DIV' && !e.querySelector('p, ul, ol, h2, h3, table, hr') && !VIDE.test(e.textContent ?? '')) {
			const p = document.createElement('p')
			p.append(...e.childNodes)
			e.replaceWith(p)
		} else e.replaceWith(...e.childNodes)
	}
	for (const e of document.body.querySelectorAll('p, h2, h3, li, strong, em'))
		if (VIDE.test(e.textContent ?? '') && !e.querySelector('img'))
			e.replaceWith(...(e.tagName === 'STRONG' || e.tagName === 'EM' ? e.childNodes : []))
	// entre deux blocs, un retour à la ligne du code n'est pas du texte
	for (const n of [...document.body.childNodes]) if (n.nodeType === 3 && VIDE.test(n.textContent ?? '')) n.remove()
	return document.body.innerHTML.replace(/\r?\n/g, ' ').replace(/>\s+<(p|ul|ol|li|h2|h3|hr|\/ul|\/ol)/g, '><$1')
}
const texte = (html: string) => {
	const { document } = new JSDOM(html).window
	sansPointsBlancs(document)
	for (const b of document.body.querySelectorAll('br')) b.replaceWith('\n')
	for (const p of document.body.querySelectorAll('p, li, h1, h2, h3, h4, div')) p.append('\n\n')
	return (document.body.textContent ?? '')
		.replace(/\r/g, '')
		.replace(/\u00a0/g, ' ')
		.replace(/[ \t]+/g, ' ')
		.replace(/ *\n */g, '\n')
		.replace(/\n{3,}/g, '\n\n')
		.trim()
}
/** Tous les mots, sans espaces : ce qui doit être identique avant et après. */
export const mots = (t: string) => t.replace(/[\s\u00a0\u200b]+/g, '')
const motsLexical = (n: unknown): string => {
	const o = n as { children?: unknown[]; root?: unknown; text?: string }
	return o.root ? motsLexical(o.root) : (o.text ?? '') + (o.children ?? []).map(motsLexical).join('')
}
const ecarts: string[] = []
const riche = (html: string, ou: string): Evenement['description'] => {
	const r = convertHTMLToLexical({ editorConfig, html: nettoyer(html), JSDOM: JSDOM as never })
	const [a, b] = [mots(texte(html)), mots(motsLexical(r))]
	if (a !== b) ecarts.push(`${ou} : ${a.length} caractères avant, ${b.length} après`)
	return r as unknown as Evenement['description']
}
/** Les descriptions des boissons viennent d’un PDF : des lignes coupées net, parfois au milieu d’un mot. */
const recoudre = (t: string) => {
	for (const m of (t ?? '').matchAll(/(\S+)\r?\n(\S+)/g)) coutures.push(`${m[1]}${m[2]}`)
	return (t ?? '')
		.replace(/(\S)\r?\n(?=\S)/g, '$1')
		.replace(/\s+/g, ' ')
		.trim()
}
const coutures: string[] = []
const propre = (t: string) =>
	(t ?? '')
		.replace(/&nbsp;?/g, ' ')
		.replace(/\s+/g, ' ')
		.trim()
const lien = (url: string) => (url === '/battle' ? '/battle/cocktails' : url || null)
const bouton = (f: Fiche, prefixe: string) => ({
	lien: lien(f[`${prefixe}_url`]),
	texte: propre(f[`${prefixe}_label`]),
})

// ── images ──
const TYPES: Record<string, string> = { jpeg: 'image/jpeg', jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' }
async function deposer(ancienId: string, nom: string, description: string, lire: () => Promise<Buffer>, ext: string) {
	const deja = await payload.find({
		collection: 'medias',
		depth: 0,
		limit: 1,
		where: { ancienId: { equals: ancienId } },
	})
	if (deja.docs[0]) return deja.docs[0].id
	const data = await lire()
	const doc = await payload.create({
		collection: 'medias',
		data: { ancienId, description } as Media,
		file: {
			data,
			mimetype: TYPES[ext] ?? 'image/png',
			name: `${slugifier(nom).slice(0, 70)}.${ext}`,
			size: data.length,
		},
	})
	return doc.id
}
const image = async (f: Fiche, champ: string, nom: string, description: string) => {
	const fichier = f[champ]
	if (!fichier) return null
	const ext = path.extname(fichier).slice(1).toLowerCase()
	const local = path.join(dossier, `${f.id}-${fichier}`)
	return deposer(
		`${f.collectionName}/${f.id}/${champ}`,
		nom,
		description,
		async () => {
			if (existsSync(local)) return readFileSync(local)
			const r = await fetch(`${capture.base}/api/files/${f.collectionId}/${f.id}/${fichier}`)
			if (!r.ok) throw new Error(`${r.status} sur l'image ${fichier}`)
			const data = Buffer.from(await r.arrayBuffer())
			writeFileSync(local, data)
			return data
		},
		ext
	)
}

/** Quelques fiches à la fois : les images d'origine font 3 Mo en moyenne. */
async function parGroupes<T>(liste: T[], n: number, faire: (x: T, i: number) => Promise<void>) {
	let suivant = 0
	await Promise.all(
		Array.from({ length: n }, async () => {
			while (suivant < liste.length) {
				const i = suivant++
				await faire(liste[i], i)
			}
		})
	)
}
const existe = async (collection: 'evenements' | 'produits', id: string) =>
	(await payload.count({ collection, where: { ancienId: { equals: id } } })).totalDocs > 0

// ── événements ──
const genre = (t: string): Evenement['genre'] =>
	/programmation/i.test(t)
		? 'programme'
		: /loup|clocktower/i.test(t)
			? 'loup-garou'
			: /jeu de r[ôo]le/i.test(t)
				? 'jeu-de-role'
				: /d[ée]couverte/i.test(t)
					? 'decouverte'
					: /tournoi|drakerion|tarot/i.test(t)
						? 'tournoi'
						: /quiz|blind|taverne games/i.test(t)
							? 'quiz'
							: /noel|avent|ans de|chandeleur|f[eê]te|coupe du monde|crois[ée]e/i.test(t)
								? 'fete'
								: 'autre'
const aParis = (d: Date, o: Intl.DateTimeFormatOptions) => d.toLocaleString('en-CA', { timeZone: 'Europe/Paris', ...o })

/**
 * L'ancienne base gardait des heures UTC, dont une partie tapée en croyant écrire l'heure de Nantes. Le texte de
 * l'annonce tranche : l'heure gardée est celle qu'il donne. Sinon, l'heure de Nantes ; et rien pour les heures de nuit.
 */
const heures = { annonce: 0, base: 0, sans: 0 }
const heureDe = (f: Fiche) => {
	const d = new Date(f.event_date)
	const nantes = aParis(d, { hour: '2-digit', hourCycle: 'h23', minute: '2-digit' })
	const brute = d.toISOString().slice(11, 16)
	const dites = [...texte(`${f.event_description} ${f.summary}`).matchAll(/\b(\d{1,2})\s?[hH:]\s?(\d{2})?\b/g)].map(m =>
		lireHeure(`${m[1]}h${m[2] ?? ''}`)
	)
	for (const h of [nantes, brute])
		if (dites.includes(h)) {
			heures.annonce++
			return h
		}
	if (Number(nantes.slice(0, 2)) < 9) {
		heures.sans++
		return null
	}
	heures.base++
	return nantes
}

await parGroupes(collections.Events, 5, async f => {
	if (await existe('evenements', f.id)) return
	const titre = propre(f.event_title)
	const affiche = await image(f, 'event_image', f.event_slug, `Affiche : ${titre}`)
	const jour = aParis(new Date(f.event_date), { day: '2-digit', month: '2-digit', year: 'numeric' }).slice(0, 10)
	await payload.create({
		collection: 'evenements',
		data: {
			_status: 'published',
			adresse: f.event_slug,
			affiche,
			aLaUne: Boolean(f.Important_One),
			ancienId: f.id,
			bouton: bouton(f, 'button'),
			createdAt: new Date(f.created).toISOString(),
			date: `${jour}T12:00:00.000Z`,
			description: riche(f.event_description, `événement ${f.event_slug}`),
			genre: genre(titre),
			heure: heureDe(f),
			resume: texte(f.summary),
			titre,
			updatedAt: new Date(f.updated).toISOString(),
		},
	})
})

// ── la carte ──
type Rayon = Produit['rayon']
const produit = async (f: Fiche, i: number, rayon: Rayon, plus: Partial<Produit> = {}) => {
	if (await existe('produits', f.id)) return
	const nom = propre(f.title)
	await payload.create({
		collection: 'produits',
		data: {
			ancienId: f.id,
			description: recoudre(f.description),
			image: await image(f, 'image', nom, nom),
			nom,
			ordre: i,
			prix: f.price,
			rayon,
			volume: f.volume || null,
			...plus,
		},
	})
}
const range = (nom: string) => [...collections[nom]].sort((a, b) => a.order - b.order)
for (const [nom, rayon] of [
	['Cocktails', 'cocktails'],
	['Mocktails', 'mocktails'],
	['Shooters', 'shooters'],
	['Short_long_drinks', 'long-drinks'],
	['Planches', 'planches'],
	['Travelers_pleasures', 'plaisirs'],
	['Softs_drinks', 'softs'],
	['Hot_drinks', 'chaudes'],
] as const)
	await parGroupes(range(nom), 4, (f, i) => produit(f, i, rayon))
for (const [nom, rayon] of [
	['Rouge', 'vins-rouges'],
	['Blanc', 'vins-blancs'],
	['Rosé', 'vins-roses'],
] as const)
	await parGroupes(
		range('Wines').filter(v => v.type === nom),
		1,
		(f, i) => produit(f, i, rayon, { prix: f.price_glass, prixGrand: f.price_bottle })
	)
const bieres = range('Beers')
const pressions = bieres.filter(b => b.description === 'Pression')
await parGroupes(
	pressions.filter(b => b.volume === 25),
	1,
	(f, i) =>
		// le 25 cl et le 50 cl étaient deux fiches : une seule, avec ses deux prix
		produit(f, i, 'bieres-pression', {
			description: '',
			prixGrand: pressions.find(b => b.volume === 50 && b.title === f.title)?.price ?? null,
			volume: null,
		})
)
await parGroupes(
	bieres.filter(b => b.description === 'Bouteille'),
	1,
	(f, i) => produit(f, i, 'bieres-bouteille', { description: '' })
)

// ── les pages ──
const forcer = options.includes('--pages')
async function page(slug: GlobalSlug, data: () => Promise<Record<string, unknown>>) {
	const avant = (await payload.findGlobal({ depth: 0, slug })) as { createdAt?: string | null }
	if (avant.createdAt && !forcer) return
	await payload.updateGlobal({ data: { ...(await data()), _status: 'published' } as never, slug })
}

const contact = une('contact_page')
const accueil = une('landing_page')
const resa = une('reservation_card')
const jeux = une('games_pages')
const qui = une('who_are_we_page')
const agenda = une('Event_page')
const pied = une('footer')

const horaires = Object.fromEntries(
	[...new JSDOM(contact.schedule_content).window.document.querySelectorAll('tr')].map(tr => {
		const [jour, plage] = [...tr.querySelectorAll('td')].map(td => propre(td.textContent as string & number & boolean))
		const [de, a] = plage.split('-').map(lireHeure)
		return [jour.toLowerCase(), { a: a ?? null, de: de ?? null, ouvert: Boolean(de) }]
	})
)
await page('pratique', async () => ({
	annonce: { active: false },
	codePostal: '44000',
	email: contact.contact_email,
	facebook: contact.facebook_url,
	horaires,
	instagram: contact.instagram_url,
	maps: contact.button_url,
	myludo: contact.myludo_url,
	// l'ancienne fiche écrivait « Kergévan » ; la rue s'appelle Kervégan
	rue: '13 rue Kervégan',
	telephone: '09 79 25 50 73',
	ville: 'Nantes',
}))

for (const [slug, nom, p] of [
	['battle-cocktails', 'Battle_Cocktails', 'cocktail'],
	['battle-mocktails', 'Battle_Mocktails', 'mocktail'],
] as const) {
	const f = une(nom)
	const cote = async (n: 1 | 2) => ({
		etoiles: f[`${p}${n}_stars`],
		image: await image(f, `${p}_${n}_image`, propre(f[`${p}${n}_title`]), propre(f[`${p}${n}_title`])),
		ingredients: texte(f[`${p}${n}_description`]).replace(/\n+/g, '\n'),
		nom: propre(f[`${p}${n}_title`]),
		points: f[`${p}${n}_score`],
	})
	await page(slug, async () => ({
		droite: await cote(2),
		gauche: await cote(1),
		motsSerie: 'victoires d’affilée',
		regles: riche(f.explanation, nom),
		seoDescription:
			p === 'cocktail'
				? 'Battle des cocktails à La Taverne des Aventuriers. Votez pour votre création préférée et décidez quel cocktail restera sur notre carte.'
				: 'Battle des mocktails à La Taverne des Aventuriers. Votez pour votre création préférée et décidez quel mocktail restera sur notre carte.',
		seoTitre:
			p === 'cocktail'
				? 'Battle des Cocktails | La Taverne des Aventuriers'
				: 'Battle des Mocktails | La Taverne des Aventuriers',
		titre: p === 'cocktail' ? '*L*a battle de *C*ocktails' : '*L*a battle de *M*ocktails',
	}))
}

await page('accueil', async () => ({
	hero: {
		accroche: propre(accueil.hero_description),
		boutonPlein: bouton(accueil, 'hero_left_button'),
		boutonSimple: bouton(accueil, 'hero_right_button'),
		titre: propre(accueil.hero_title).replace('&nbspdes', ' des'),
	},
	histoire: {
		bouton: bouton(accueil, 'description_button'),
		image: await image(accueil, 'description_image', 'nain-de-la-taverne', 'Un nain joyeux, chope à la main'),
		texte: riche(accueil.description_text, 'accueil, histoire'),
		titre: propre(accueil.description_title),
	},
	seoDescription:
		'La Taverne des Aventuriers, bar à jeux médiéval-fantastique à Nantes. 90+ jeux de société, cocktails et ambiance unique au centre-ville.',
	seoTitre: 'Bar à Jeux Médiéval à Nantes | La Taverne des Aventuriers',
	soirees: { bouton: { lien: '/evenements', texte: 'Tous les événements' }, titre: propre(accueil.events_title) },
	venue: {
		boutonPlein: bouton(resa, 'button'),
		boutonSimple: bouton(resa, 'button_myludo'),
		image: await image(resa, 'image', 'preparez-votre-venue', 'Des aventuriers attablés préparent leur soirée'),
		texte: riche(resa.description, 'accueil, venue'),
		titre: propre(resa.title),
	},
}))
await page('agenda', async () => ({
	intro: riche(agenda.event_description, 'agenda'),
	seoDescription:
		'Quiz, loup-garou, jeu de rôle, tournois : toutes les soirées de La Taverne des Aventuriers, bar à jeux à Nantes.',
	seoTitre: 'Événements & Animations | La Taverne des Aventuriers',
	titre: propre(agenda.page_title),
	titreAvenir: 'Les prochaines quêtes',
}))
await page('la-carte', async () => ({
	battle: {
		phrase: 'Deux créations s’affrontent chaque mois. Commandez votre préférée, elle marque un point.',
		titre: '*L*e duel du mois',
	},
	seoDescription:
		'Découvrez nos cocktails, bières artisanales et planches à partager. Menu thématique médiéval dans votre bar à jeux à Nantes.',
	seoTitre: 'Carte & Boissons | La Taverne des Aventuriers',
	titre: '*L*a *C*arte',
}))
await page('ludotheque', async () => ({
	intro: riche(jeux.games_hero_description, 'ludothèque'),
	jeux: await Promise.all(
		[1, 2, 3].map(async n => ({
			bouton: propre(jeux[`card${n}_button_label`]),
			image: await image(
				jeux,
				`card${n}_image`,
				propre(jeux[`card${n}_title`]),
				`La boîte du jeu ${propre(jeux[`card${n}_title`])}`
			),
			lien: jeux[`card${n}_button_url`],
			nom: propre(jeux[`card${n}_title`]),
			texte: jeux[`card${n}_description`].replace(/\r/g, '').trim(),
		}))
	),
	myludo: {
		bouton: { lien: jeux.myludo_component_url, texte: propre(jeux.myludo_component_label) },
		image: await image(jeux, 'myludo_component_image', 'collection-myludo', 'La collection de la taverne sur MyLudo'),
		titre: propre(jeux.myludo_component_title),
	},
	seoDescription:
		'Découvrez notre collection de plus de 90 jeux de société à Nantes. Des grands classiques aux nouveautés, venez jouer dans une ambiance médiévale unique.',
	seoTitre: 'Ludothèque | La Taverne des Aventuriers',
	titre: propre(jeux.games_hero_title),
	titreJeux: propre(jeux.Card_Title),
}))
await page('reservation', async () => ({
	seoDescription:
		'Réservez votre table à La Taverne des Aventuriers. Bar à jeux médiéval idéal pour vos événements et soirées de groupe au centre de Nantes.',
	seoTitre: 'Réservation | La Taverne des Aventuriers',
	texte: riche(une('reservation_page').description, 'réservation'),
	titre: propre(une('reservation_page').how_to_title),
}))
await page('contact', async () => {
	const doc = new JSDOM(contact.temporary_field).window.document
	const src = doc.querySelector('img')?.getAttribute('src')
	const plan = src
		? await deposer(
				'contact_page/plan',
				'logo-de-la-taverne',
				'La Taverne des Aventuriers : une épée, un dragon et deux dés',
				async () => Buffer.from(src.split(',')[1], 'base64'),
				'png'
			)
		: null
	doc.querySelector('img')?.remove()
	return {
		acces: riche(doc.body.innerHTML, 'contact, accès'),
		image: await image(contact, 'howtosection_image', 'elfe-et-nain', 'Un elfe et un nain attablés'),
		plan,
		seoDescription:
			"Contactez La Taverne des Aventuriers à Nantes. Réservations, horaires d'ouverture, accès et localisation de votre bar à jeux au centre-ville.",
		seoTitre: 'Contact | La Taverne des Aventuriers',
		texte: riche(contact.howtosection_description, 'contact'),
		titre: propre(contact.howtosection_title),
	}
})
await page('qui-sommes-nous', async () => ({
	chapitres: [
		{ infos: false, texte: riche(qui.description_card_1, 'qui, 1'), titre: '' },
		{ infos: false, texte: riche(qui.description_card_2, 'qui, 2'), titre: propre(qui.our_history_title) },
		{ infos: false, texte: riche(qui.description_card_3, 'qui, 3'), titre: propre(qui.our_services_title) },
		{ infos: false, texte: riche(qui.description_card_4, 'qui, 4'), titre: propre(qui.team_title) },
		// l'adresse et les horaires recopiés ici viennent maintenant de « Horaires et contact »
		{
			infos: true,
			texte: riche('<p>À deux pas du centre-ville (Village)</p>', 'qui, 5'),
			titre: propre(qui.information_title),
		},
	],
	seoDescription:
		"Découvrez l'histoire de La Taverne des Aventuriers, bar à jeux médiéval à Nantes. Notre concept unique et notre collection de jeux vous attendent.",
	seoTitre: 'Qui Sommes-Nous | La Taverne des Aventuriers',
	titre: propre(qui.who_are_we_title),
}))
await page('mentions-legales', async () => ({
	seoDescription:
		"Mentions légales et informations réglementaires de La Taverne des Aventuriers, bar à jeux à Nantes. SIRET, conditions d'utilisation et droits d'auteur.",
	seoTitre: 'Mentions Légales | La Taverne des Aventuriers',
	texte: riche(readFileSync(new URL('./mentions-legales.html', import.meta.url), 'utf8'), 'mentions légales'),
	titre: '*M*entions *L*égales',
}))
await page('site', async () => ({
	menu: range('Navbar').map(e => ({ lien: e.url, texte: propre(e.label) })),
	pied: [
		{
			liens: [
				{ lien: pied.menu_url, texte: propre(pied.menu_link_title) },
				{ lien: pied.events_url, texte: propre(pied.events_title) },
				{ lien: pied.game_library_url, texte: propre(pied.game_library_title) },
				{ lien: pied.description_url, texte: propre(pied.description_title) },
			],
			titre: 'Le Bar',
		},
		{
			liens: [
				{ lien: pied.contact_url, texte: propre(pied.contact_title) },
				{ lien: pied.reservation_url, texte: propre(pied.reservation_link_label) },
				{ lien: '/mentions-legales', texte: 'Mentions légales' },
				{ lien: '/plan-du-site', texte: 'Plan du site' },
			],
			titre: 'Support',
		},
	],
	titreReseaux: 'Réseaux sociaux',
}))

// ── vérification ──
const [evenements, produits, medias] = await Promise.all([
	payload.find({ collection: 'evenements', depth: 0, limit: 0, pagination: false }),
	payload.find({ collection: 'produits', depth: 0, limit: 0, pagination: false }),
	payload.count({ collection: 'medias' }),
])
const adresses = new Map(evenements.docs.map(e => [e.ancienId, e.adresse]))
for (const f of collections.Events)
	if (adresses.get(f.id) !== f.event_slug) ecarts.push(`adresse perdue : ${f.event_slug}`)
const sansAffiche = evenements.docs.filter(e => !e.affiche).length
const attendus =
	[
		'Cocktails',
		'Mocktails',
		'Shooters',
		'Short_long_drinks',
		'Planches',
		'Travelers_pleasures',
		'Softs_drinks',
		'Hot_drinks',
		'Wines',
		'Beers',
	].reduce((n, c) => n + collections[c].length, 0) - pressions.filter(b => b.volume === 50).length
console.log(`Événements : ${evenements.docs.length} / ${collections.Events.length} (sans affiche : ${sansAffiche})`)
console.log(`Carte : ${produits.docs.length} / ${attendus} · Images : ${medias.totalDocs}`)
console.log(`Heures : ${JSON.stringify(heures)}`)
console.log(
	`Genres : ${JSON.stringify(
		Object.groupBy(evenements.docs, e => e.genre ?? '?'),
		(_, v) => (Array.isArray(v) ? v.length : v)
	)}`
)
if (coutures.length) console.log(`Mots recousus, à relire : ${coutures.join(', ')}`)
console.log(
	ecarts.length ? `ÉCARTS (${ecarts.length}) :\n${ecarts.join('\n')}` : 'Aucun mot perdu, aucune adresse changée.'
)
await payload.destroy()
process.exit(ecarts.length ? 1 : 0)
