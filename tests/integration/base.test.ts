import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { type PostgresAdapter, sql } from '@payloadcms/db-postgres'
import { createLocalReq, getPayload, type Payload, type PayloadRequest } from 'payload'
import sharp from 'sharp'
import { redater } from '../../src/lib/redater'
import { texteDe } from '../../src/lib/texte'
import type { BattleCocktail, Evenement, QuiSommesNous } from '../../src/payload-types'
import { preparer } from '../outils/base'
import { COMPTE } from '../outils/reglages'

/**
 * L'admin et ses raccourcis sur une vraie base, faite comme en production : les migrations, puis le contenu repris de
 * l'ancien site.
 */
let payload: Payload
let req: PayloadRequest
let raccourcis: typeof import('../../src/payload/raccourcis').raccourcis

beforeAll(async () => {
	process.env.DATABASE_URI = await preparer('taverne_integration')
	const { default: config } = await import('../../src/payload.config')
	;({ raccourcis } = await import('../../src/payload/raccourcis'))
	payload = await getPayload({ config })
	const { docs } = await payload.find({ collection: 'equipe', where: { email: { equals: COMPTE.email } } })
	req = await createLocalReq({ user: { ...docs[0], collection: 'equipe' } }, payload)
}, 120_000)
afterAll(async () => {
	await payload?.destroy()
})

/** Appelle un raccourci comme le ferait l'accueil de l'admin. */
async function geste(chemin: string, corps: unknown, visiteur = false) {
	const e = raccourcis.find(r => r.path === `/taverne${chemin}`)
	if (!e) throw new Error(`Aucun raccourci ${chemin}`)
	// chaque appel a sa propre demande, comme sur le serveur : elle porte la transaction
	const demande = await createLocalReq({ user: visiteur ? undefined : (req.user ?? undefined) }, payload)
	const r = await e.handler(Object.assign(demande, { json: async () => corps }))
	return { corps: (await r.json()) as Record<string, never> & { error?: string }, statut: r.status }
}
const jour = (j: string) => `${j}T12:00:00.000Z`

describe('le contenu repris de l’ancien site', () => {
	test('est complet', async () => {
		const compte = async (collection: 'evenements' | 'medias' | 'produits') =>
			(await payload.count({ collection })).totalDocs
		expect([await compte('evenements'), await compte('produits'), await compte('medias')]).toEqual([108, 57, 146])
	})
	test('garde les adresses des soirées, toutes différentes et toutes en ligne', async () => {
		const { docs } = await payload.find({ collection: 'evenements', depth: 0, pagination: false })
		expect(new Set(docs.map(d => d.adresse)).size).toBe(108)
		expect(docs.every(d => d._status === 'published' && d.titre && d.affiche)).toBe(true)
	})
	test('n’emporte aucun compte de l’ancien site', async () =>
		expect((await payload.count({ collection: 'equipe' })).totalDocs).toBe(1))
	test('laisse les compteurs prêts : la fiche suivante se crée sans collision', async () => {
		const p = await payload.create({ collection: 'produits', data: { nom: 'Essai', prix: 5, rayon: 'softs' } })
		await payload.delete({ collection: 'produits', id: p.id })
		expect(p.id).toBeGreaterThan(57)
	})
})

describe('un visiteur', () => {
	test('ne lit ni les fiches, ni l’équipe', async () => {
		for (const collection of ['evenements', 'produits', 'equipe'] as const)
			await expect(payload.find({ collection, overrideAccess: false })).rejects.toThrow()
	})
	test('ne change rien', async () => {
		await expect(
			payload.create({
				collection: 'equipe',
				data: { email: 'x@y.fr', password: 'intrus-dans-la-place', prenom: 'X' },
				overrideAccess: false,
			})
		).rejects.toThrow()
		await expect(payload.updateGlobal({ data: {}, overrideAccess: false, slug: 'accueil' })).rejects.toThrow()
	})
	test('ne peut se servir d’aucun raccourci', async () => {
		for (const r of raccourcis) expect((await geste(r.path.replace('/taverne', ''), {}, true)).statut).toBe(401)
	})
})

describe('le duel', () => {
	const points = async () => (await payload.findGlobal({ slug: 'battle-cocktails' })).gauche?.points ?? 0
	test('deux personnes qui comptent en même temps ne s’effacent pas', async () => {
		const avant = await points()
		await Promise.all(Array.from({ length: 10 }, () => geste('/point', { cote: 'gauche', duel: 'cocktails', plus: 1 })))
		expect(await points()).toBe(avant + 10)
	})
	test('ne descend jamais sous zéro et refuse n’importe quoi', async () => {
		expect((await geste('/point', { cote: 'gauche', duel: 'cocktails', plus: -1000 })).corps).toMatchObject({
			points: 0,
		})
		for (const faux of [
			{ cote: 'haut', duel: 'cocktails', plus: 1 },
			{ cote: 'gauche', duel: 'x"; DROP', plus: 1 },
			{ cote: 'gauche', duel: 'cocktails', plus: 1.5 },
		])
			expect((await geste('/point', faux)).statut).toBe(400)
	})
	test('le gagnant reste, son étoile en plus ; le nouveau venu part de zéro', async () => {
		const avant = await payload.findGlobal({ slug: 'battle-mocktails' })
		expect((await geste('/nouveau-duel', { duel: 'mocktails', gagnant: 'droite', nom: ' ' })).statut).toBe(400)
		await geste('/nouveau-duel', {
			duel: 'mocktails',
			gagnant: 'droite',
			ingredients: 'Menthe',
			nom: 'Souffle du givre',
		})
		const apres = await payload.findGlobal({ slug: 'battle-mocktails' })
		expect(apres.droite).toMatchObject({ etoiles: (avant.droite?.etoiles ?? 0) + 1, nom: avant.droite?.nom, points: 0 })
		expect(apres.gauche).toMatchObject({ etoiles: 0, nom: 'Souffle du givre', points: 0 })
	})
	test('lancé deux fois d’un coup, il ne change qu’une fois', async () => {
		const { droite, gauche } = await payload.findGlobal({ slug: 'battle-mocktails' })
		const corps = { contre: [gauche?.nom, droite?.nom], duel: 'mocktails', gagnant: 'droite' }
		const reponses = await Promise.all(['Un', 'Deux'].map(nom => geste('/nouveau-duel', { ...corps, nom })))
		expect(reponses.map(r => r.statut).sort()).toEqual([200, 409])
		expect((await payload.findGlobal({ slug: 'battle-mocktails' })).droite?.etoiles).toBe((droite?.etoiles ?? 0) + 1)
	})
})

describe('un formulaire resté ouvert', () => {
	const demande = () => createLocalReq({ user: req.user ?? undefined }, payload)
	const ouvrir = async (slug: 'battle-cocktails' | 'pratique') =>
		(await payload.findGlobal({ depth: 0, req: await demande(), slug })) as unknown as Record<string, never>
	const enregistrer = async (slug: 'battle-cocktails' | 'pratique', data: Record<string, unknown>) =>
		payload.updateGlobal({ data, req: await demande(), slug })
	test('n’efface pas les points comptés pendant qu’on écrit', async () => {
		const fiche = await ouvrir('battle-cocktails')
		const { nom, points } = (fiche as unknown as BattleCocktail).gauche ?? {}
		await geste('/point', { cote: 'gauche', duel: 'cocktails', plus: 5 })
		await enregistrer('battle-cocktails', { ...fiche, gauche: { ...(fiche.gauche as object), ingredients: 'Citron' } })
		expect((await payload.findGlobal({ slug: 'battle-cocktails' })).gauche).toMatchObject({
			ingredients: 'Citron',
			nom,
			points: (points ?? 0) + 5,
		})
	})
	test('n’efface ni la fermeture ni l’annonce ajoutées entre-temps', async () => {
		const fiche = await ouvrir('pratique')
		await geste('/fermeture', { du: jour('2027-02-02'), motif: 'Chandeleur' })
		await geste('/annonce', { active: true, texte: 'Crêpes ce soir' })
		await enregistrer('pratique', { ...fiche, telephone: '02 40 00 00 00' })
		const { annonce, exceptions, telephone } = await payload.findGlobal({ slug: 'pratique' })
		expect(telephone).toBe('02 40 00 00 00')
		expect(annonce).toMatchObject({ active: true, texte: 'Crêpes ce soir' })
		expect(exceptions?.at(-1)?.motif).toBe('Chandeleur')
		await enregistrer('pratique', { ...(await ouvrir('pratique')), telephone: fiche.telephone })
		await geste('/annonce', { active: false })
		await geste('/rouvrir', { id: exceptions?.at(-1)?.id })
	})
	test('quatre fermetures d’un coup : les quatre restent', async () => {
		const jours = ['2027-07-01', '2027-07-02', '2027-07-03', '2027-07-04']
		await Promise.all(jours.map(j => geste('/fermeture', { du: jour(j), motif: `Été ${j}` })))
		const { exceptions } = await payload.findGlobal({ slug: 'pratique' })
		const mises = (exceptions ?? []).filter(e => e.motif.startsWith('Été'))
		expect(mises.map(e => e.motif).sort()).toEqual(jours.map(j => `Été ${j}`))
		for (const { id } of mises) await geste('/rouvrir', { id })
	})
	test('ne montre sa copie de travail qu’à l’équipe', async () =>
		expect(await payload.findGlobal({ slug: 'pratique' })).not.toHaveProperty('vu'))
})

describe('une page du site ouverte deux fois', () => {
	const demande = () => createLocalReq({ user: req.user ?? undefined }, payload)
	for (const slug of ['contact', 'qui-sommes-nous'] as const)
		test(`${slug} : le texte de l’un et celui de l’autre restent, puis partent en ligne ensemble`, async () => {
			const ouvrir = async () =>
				(await payload.findGlobal({ depth: 0, draft: true, req: await demande(), slug })) as unknown as Record<
					string,
					unknown
				>
			const garder = async (data: Record<string, unknown>, draft = true) =>
				payload.updateGlobal({ data, draft, req: await demande(), slug })
			const [a, b] = [await ouvrir(), await ouvrir()]
			await garder({ ...a, _status: 'draft', titre: 'Écrit par A' })
			await garder({ ...b, _status: 'draft', seoTitre: 'Écrit par B' })
			expect(await ouvrir()).toMatchObject({ seoTitre: 'Écrit par B', titre: 'Écrit par A' })
			// rien n'est en ligne avant qu'on le demande
			expect((await payload.findGlobal({ slug })).titre).toBe(a.titre as string)
			// l'écran de B montre encore l'ancien titre : il ne met pas en ligne ce qu'il n'a pas lu
			const refus = await garder({ ...b, _status: 'published', seoTitre: 'Écrit par B' }, false).catch(e => e)
			expect(refus).toMatchObject({ data: { relire: ['Titre'] }, status: 409 })
			expect((await payload.findGlobal({ slug })).titre).toBe(a.titre as string)
			await garder({ ...(await ouvrir()), _status: 'published' }, false)
			expect(await payload.findGlobal({ slug })).toMatchObject({ seoTitre: 'Écrit par B', titre: 'Écrit par A' })
			const { vu: _v, ...depart } = a
			await garder({ ...depart, _status: 'published' }, false)
			expect((await payload.findGlobal({ slug })).titre).toBe(a.titre as string)
		})
})

test('un chapitre ajouté par quelqu’un d’autre survit à tout ce qu’on écrit sans le voir', async () => {
	const slug = 'qui-sommes-nous'
	const demande = () => createLocalReq({ user: req.user ?? undefined }, payload)
	const garder = async (data: object) =>
		(await payload.updateGlobal({
			data: { ...data, _status: 'draft' },
			draft: true,
			req: await demande(),
			slug,
		})) as QuiSommesNous
	const ouvrir = async () => payload.findGlobal({ depth: 0, draft: true, req: await demande(), slug })
	const [a, b] = [await ouvrir(), await ouvrir()]
	const chapitres = a.chapitres ?? []
	await garder({ ...b, chapitres: [...chapitres, { titre: 'Ajouté par B' }] })
	// l'écran de A ne montre pas la nouvelle ligne, et la renvoie donc sans elle, deux fois de suite
	const a1 = await garder({ ...a, titre: 'Un' })
	await garder({ ...a1, chapitres, titre: 'Deux' })
	const lue = await ouvrir()
	expect(lue.titre).toBe('Deux')
	expect(lue.chapitres?.map(c => c.titre)).toEqual([...chapitres.map(c => c.titre), 'Ajouté par B'])
	await garder({ ...lue, chapitres, titre: a.titre })
	expect((await ouvrir()).chapitres).toHaveLength(chapitres.length)
})

test('un duel renommé pendant qu’on écrit ses ingrédients : refusé, avec le nom de la case', async () => {
	const slug = 'battle-cocktails'
	const demande = () => createLocalReq({ user: req.user ?? undefined }, payload)
	const ouvrir = async () => payload.findGlobal({ depth: 0, req: await demande(), slug })
	const garder = async (data: object) => payload.updateGlobal({ data, depth: 0, req: await demande(), slug })
	const [a, b] = [await ouvrir(), await ouvrir()]
	await garder({ ...b, gauche: { ...b.gauche, nom: 'Renommé' } })
	const refus = await garder({ ...a, gauche: { ...a.gauche, ingredients: 'Rhum\nCitron' } }).catch(e => e)
	expect(refus).toMatchObject({ data: { relire: [expect.any(String)] }, status: 409 })
	expect(refus.data.relire[0]).not.toBe('gauche')
	const lue = await ouvrir()
	expect(lue.gauche?.ingredients).toEqual(a.gauche?.ingredients)
	await garder({ ...lue, gauche: { ...lue.gauche, nom: a.gauche?.nom } })
})

describe('une fiche ouverte pendant qu’on la change ailleurs', () => {
	const demande = () => createLocalReq({ user: req.user ?? undefined }, payload)
	type Slug = 'evenements' | 'produits'
	const ouvrir = async (collection: Slug, id: number) =>
		(await payload.findByID({ collection, depth: 0, draft: true, id, req: await demande() })) as unknown as Record<
			string,
			unknown
		>
	const enregistrer = async (collection: Slug, id: number, data: Record<string, unknown>, draft = false) =>
		(await payload.update({ collection, data, depth: 0, draft, id, req: await demande() })) as unknown as Record<
			string,
			unknown
		>
	const boisson = async () => (await payload.find({ collection: 'produits', depth: 0, limit: 1, sort: 'id' })).docs[0]

	test('un prix et « épuisé » touchés coup sur coup : les deux restent, à chaque fois', async () => {
		const { id } = await boisson()
		for (let prix = 11; prix < 21; prix++) {
			const epuise = prix % 2 === 0
			await Promise.all([enregistrer('produits', id, { prix }), enregistrer('produits', id, { epuise })])
			expect(await boisson()).toMatchObject({ epuise, prix })
		}
	})
	test('une description écrite dans une vieille fiche ne remet pas l’ancien prix', async () => {
		const { id } = await boisson()
		const fiche = await ouvrir('produits', id)
		await enregistrer('produits', id, { epuise: true, prix: 9 })
		await enregistrer('produits', id, { ...fiche, description: 'Au gingembre' })
		expect(await boisson()).toMatchObject({ description: 'Au gingembre', epuise: true, prix: 9 })
	})
	test('la même description de boisson à deux : on le dit', async () => {
		const { id } = await boisson()
		const [a, b] = [await ouvrir('produits', id), await ouvrir('produits', id)]
		await enregistrer('produits', id, { ...b, description: 'Selon B' })
		expect(await enregistrer('produits', id, { ...a, description: 'Selon A' })).toMatchObject({
			conflits: ['Description'],
			description: 'Selon A',
		})
	})
	test('une soirée écrite à deux garde le texte de l’un et l’heure de l’autre, même en brouillon', async () => {
		const { docs } = await payload.find({ collection: 'evenements', depth: 0, limit: 1, sort: 'id' })
		const { id } = docs[0]
		const [a, b] = [await ouvrir('evenements', id), await ouvrir('evenements', id)]
		await enregistrer('evenements', id, { ...a, _status: 'draft', resume: 'Venez masqués' }, true)
		const apres = await enregistrer('evenements', id, { ...b, _status: 'draft', heure: '20:15' }, true)
		expect(apres).toMatchObject({ heure: '20:15', resume: 'Venez masqués' })
		// ce que la fiche a reçu en retour sert de point de départ : effacer un mot qu'on vient d'écrire l'efface
		await enregistrer('evenements', id, { ...apres, resume: docs[0].resume }, true)
		expect(await ouvrir('evenements', id)).toMatchObject({ heure: '20:15', resume: docs[0].resume })
		// l'un met en ligne pendant que l'autre écrit : son brouillon reste un brouillon
		const c = await ouvrir('evenements', id)
		await enregistrer('evenements', id, { ...c, _status: 'published' })
		await enregistrer('evenements', id, { ...c, _status: 'draft', resume: 'À relire' }, true)
		expect((await payload.findByID({ collection: 'evenements', id })).resume).toBe(docs[0].resume)
		expect(await ouvrir('evenements', id)).toMatchObject({ _status: 'draft', resume: 'À relire' })
	})
	test('la même case écrite à deux : on le dit, et les mots remplacés restent dans l’historique', async () => {
		const { docs } = await payload.find({ collection: 'evenements', depth: 0, limit: 1, sort: '-id' })
		const { id } = docs[0]
		const ecrire = async (ecran: string, data: Record<string, unknown>) => {
			const r = await demande()
			r.headers = new Headers({ 'x-ecran': ecran })
			return (await payload.update({
				autosave: true,
				collection: 'evenements',
				data: { ...data, _status: 'draft' },
				depth: 0,
				draft: true,
				id,
				req: r,
			})) as unknown as Record<string, unknown>
		}
		const versions = async () =>
			(await payload.findVersions({ collection: 'evenements', limit: 0, where: { parent: { equals: id } } })).docs
		const [a, b] = [await ouvrir('evenements', id), await ouvrir('evenements', id)]
		const a1 = await ecrire('A', { ...a, resume: 'Les mots' })
		const a2 = await ecrire('A', { ...a1, resume: 'Les mots de A' })
		expect(a2).not.toHaveProperty('conflits')
		const combien = (await versions()).length
		const b1 = await ecrire('B', { ...b, resume: 'Les mots de B' })
		expect(b1).toMatchObject({ conflits: ['En bref'], resume: 'Les mots de B' })
		// une seule main qui continue n'empile pas les versions
		await ecrire('B', { ...b1, resume: 'Les mots de B, encore' })
		const apres = await versions()
		expect(apres).toHaveLength(combien + 1)
		expect(apres.map(v => v.version.resume)).toContain('Les mots de A')
		// à deux sur des cases différentes, rien n'est remplacé : l'historique ne se remplit pas
		let [ca, cb] = [await ouvrir('evenements', id), await ouvrir('evenements', id)]
		for (let i = 10; i < 16; i++) {
			ca = await ecrire('A', { ...ca, heure: `19:${i}`, resume: 'Les mots de B, encore' })
			cb = await ecrire('B', { ...cb, fin: `23:${i}` })
		}
		expect(await versions()).toHaveLength(combien + 1)
		// une réponse perdue : A efface sa phrase, elle s'efface
		await ecrire('A', { ...ca, titre: 'Tapé puis regretté' })
		expect(await ecrire('A', { ...ca })).toMatchObject({ titre: ca.titre })
		// un vieil écran change autre chose : les mots de B restent
		expect(await ecrire('C', { ...a2, heure: '21:00' })).toMatchObject({
			heure: '21:00',
			resume: 'Les mots de B, encore',
		})
	})
	test('refusé, puis on continue sans relire : les mots de l’autre ne partent toujours pas en ligne', async () => {
		const e = await payload.create({
			collection: 'evenements',
			data: {
				_status: 'published',
				date: jour('2027-11-05'),
				genre: 'quiz',
				resume: 'Avant',
				titre: 'À deux',
			} as Evenement,
		})
		const ecrire = async (ecran: string, data: Record<string, unknown>, enLigne = false) => {
			const r = await demande()
			r.headers = new Headers({ 'x-ecran': ecran })
			const _status = enLigne ? ('published' as const) : ('draft' as const)
			return (await payload.update({
				autosave: !enLigne,
				collection: 'evenements',
				data: { ...data, _status },
				depth: 0,
				draft: !enLigne,
				id: e.id,
				req: r,
			})) as unknown as Record<string, unknown>
		}
		const [a, b] = [await ouvrir('evenements', e.id), await ouvrir('evenements', e.id)]
		await ecrire('B', { ...b, resume: 'Pas finis' })
		await expect(ecrire('A', { ...a, heure: '20:10' }, true)).rejects.toThrow('En bref')
		// gardé en brouillon, sans que l'écran ait rien reçu
		await ecrire('A', { ...a, heure: '20:10' })
		await expect(ecrire('A', { ...a, heure: '20:10' }, true)).rejects.toThrow('En bref')
		expect(await ecrire('A', { ...a, heure: '20:10', resume: 'Les miens' })).toMatchObject({ conflits: ['En bref'] })
		expect((await payload.findByID({ collection: 'evenements', id: e.id })).resume).toBe('Avant')
		await payload.delete({ collection: 'evenements', id: e.id })
	})
	test('un geste d’ailleurs, sans formulaire, change aussi de main : le prix de l’accueil, « Remettre »', async () => {
		const ecrire = async (
			slug: 'evenements' | 'produits',
			id: number,
			data: Record<string, unknown>,
			draft = false
		) => {
			const r = await demande()
			r.headers = new Headers({ 'x-ecran': 'A' })
			return (await payload.update({
				autosave: draft,
				collection: slug,
				data,
				depth: 0,
				draft,
				id,
				req: r,
			})) as unknown as Record<string, unknown>
		}
		const { docs } = await payload.find({ collection: 'produits', depth: 0, limit: 1, sort: 'id' })
		const boisson = docs[0]
		const a1 = await ecrire('produits', boisson.id, { ...(await ouvrir('produits', boisson.id)), prix: 11 })
		await payload.update({ collection: 'produits', data: { prix: 12 }, id: boisson.id, req: await demande() })
		expect(await ecrire('produits', boisson.id, { ...a1, prix: 13 })).toMatchObject({ conflits: ['Prix'], prix: 13 })
		await payload.update({ collection: 'produits', data: { prix: boisson.prix }, id: boisson.id })

		const e = await payload.create({
			collection: 'evenements',
			data: {
				_status: 'published',
				date: jour('2027-11-12'),
				genre: 'quiz',
				resume: 'Un',
				titre: 'Remise',
			} as Evenement,
		})
		const b1 = await ecrire(
			'evenements',
			e.id,
			{ ...(await ouvrir('evenements', e.id)), _status: 'draft', resume: 'Deux' },
			true
		)
		const { docs: versions } = await payload.findVersions({
			collection: 'evenements',
			where: { parent: { equals: e.id }, 'version.resume': { equals: 'Un' } },
		})
		expect((await geste('/remettre', { id: e.id, slug: 'evenements', version: versions[0].id })).statut).toBe(200)
		await expect(ecrire('evenements', e.id, { ...b1, _status: 'published', heure: '20:10' })).rejects.toThrow('En bref')
		await payload.delete({ collection: 'evenements', id: e.id })
	})
	test('un duel renommé, la réponse perdue, un verre servi : on réenregistre sans se heurter à soi-même', async () => {
		const lire = async () =>
			(await payload.findGlobal({ depth: 0, req: await demande(), slug: 'battle-mocktails' })) as unknown as Record<
				string,
				unknown
			> & { gauche: { ingredients?: string; nom: string; points: number } }
		const ecrire = async (data: Record<string, unknown>) => {
			const r = await demande()
			r.headers = new Headers({ 'x-ecran': 'A' })
			return payload.updateGlobal({ data, req: r, slug: 'battle-mocktails' })
		}
		const avant = await lire()
		const gauche = { ...avant.gauche, nom: 'Renommé seul' }
		await ecrire({ ...avant, gauche })
		await geste('/point', { cote: 'gauche', duel: 'mocktails', plus: 1 })
		await ecrire({ ...avant, gauche: { ...gauche, ingredients: 'Menthe' } })
		expect((await lire()).gauche).toMatchObject({
			ingredients: 'Menthe',
			nom: 'Renommé seul',
			points: (avant.gauche.points ?? 0) + 1,
		})
		const apres = await lire()
		await ecrire({ ...apres, gauche: { ...avant.gauche, points: apres.gauche.points } })
	})
	test('la copie de travail ne sort ni dans les listes, ni pour un visiteur', async () => {
		const { docs } = await payload.find({ collection: 'produits', limit: 1, req: await demande() })
		expect(docs[0]).not.toHaveProperty('vu')
		expect(await payload.findByID({ collection: 'produits', id: docs[0].id })).not.toHaveProperty('vu')
	})
})

describe('les images', () => {
	test('leur liste reste à l’équipe, leur fichier est à tous', async () => {
		await expect(payload.find({ collection: 'medias', overrideAccess: false })).rejects.toThrow()
		const { read } = payload.collections.medias.config.access
		const visiteur = { req: { ...req, user: null } as PayloadRequest }
		expect(await read({ ...visiteur, isReadingStaticFile: true })).toBe(true)
	})
	test('celle qui sert encore ne se supprime pas, et on dit où elle est', async () => {
		const { docs } = await payload.find({ collection: 'evenements', depth: 0, limit: 1, sort: 'id' })
		await expect(payload.delete({ collection: 'medias', id: Number(docs[0].affiche), req })).rejects.toThrow(
			`la soirée « ${docs[0].titre} »`
		)
		await expect(
			payload.update({
				collection: 'medias',
				data: { deletedAt: new Date().toISOString() },
				id: Number(docs[0].affiche),
				req,
			})
		).rejects.toThrow('Cette image sert encore')
	})
	test('un format que le site ne sait pas montrer est refusé', async () => {
		const data = Buffer.from('BM'.padEnd(80, '\0'))
		const file = { data, mimetype: 'image/bmp', name: 'photo.bmp', size: data.length }
		await expect(payload.create({ collection: 'medias', data: { description: 'Essai' }, file })).rejects.toThrow()
	})
	test('le fichier d’une image ne se remplace pas ; celle qui ne sert à rien va à la corbeille, et en revient', async () => {
		const data = await sharp({ create: { background: '#fff', channels: 3, height: 40, width: 30 } })
			.png()
			.toBuffer()
		const file = () => ({ data, mimetype: 'image/png', name: `${crypto.randomUUID()}.png`, size: data.length })
		const { id } = await payload.create({ collection: 'medias', data: { description: 'Essai' }, file: file() })
		await expect(payload.update({ collection: 'medias', data: {}, file: file(), id })).rejects.toThrow(
			'ne se remplace pas'
		)
		const poser = (deletedAt: string | null) =>
			payload.update({ collection: 'medias', data: { deletedAt }, id, trash: true })
		await poser(new Date().toISOString())
		expect((await payload.count({ collection: 'medias', where: { id: { equals: id } } })).totalDocs).toBe(0)
		await poser(null)
		expect((await payload.count({ collection: 'medias', where: { id: { equals: id } } })).totalDocs).toBe(1)
		await payload.delete({ collection: 'medias', id })
	})
})

describe('les soirées', () => {
	const creer = (data: Partial<Evenement>, draft = false) =>
		payload.create({
			collection: 'evenements',
			data: { _status: 'published', genre: 'quiz', ...data } as Evenement,
			draft,
		})
	test('l’adresse se fabrique seule, et ne se répète pas', async () => {
		const [a, b] = [
			await creer({ date: jour('2027-03-05'), titre: 'Quiz d’essai' }),
			await creer({ date: jour('2027-03-12'), titre: 'Quiz d’essai' }),
		]
		expect(a.adresse).toBe('quiz-d-essai-mars-2027')
		expect(b.adresse).toBe('quiz-d-essai-mars-2027-2')
		const change = await payload.update({ collection: 'evenements', data: { titre: 'Un autre nom' }, id: a.id })
		expect(change.adresse).toBe('quiz-d-essai-mars-2027')
	})
	test('refaire : même texte, même affiche, nouvelle date, et rien en ligne avant relecture', async () => {
		const { docs } = await payload.find({
			collection: 'evenements',
			depth: 0,
			limit: 1,
			where: { titre: { like: 'Kaamelott' } },
		})
		const { corps } = await geste('/refaire', { date: jour('2027-04-09'), id: docs[0].id })
		const copie = await payload.findByID({ collection: 'evenements', depth: 0, draft: true, id: Number(corps.id) })
		expect(copie).toMatchObject({
			_status: 'draft',
			affiche: docs[0].affiche,
			date: jour('2027-04-09'),
			resume: docs[0].resume,
		})
		// le texte est le même, à la date près
		const mots = (d: Evenement['description']) => (d ? texteDe(d.root as never) : '')
		const attendu = redater(mots(docs[0].description), new Date(docs[0].date), new Date(jour('2027-04-09')))
		expect(mots(copie.description)).toBe(attendu)
		expect(copie.adresse).not.toBe(docs[0].adresse)
		expect((await geste('/refaire', { date: 'jamais', id: docs[0].id })).statut).toBe(400)
		expect((await geste('/refaire', { date: jour('2027-04-09'), id: 999999 })).statut).toBe(404)
	})
	test('refaire un brouillon jamais mis en ligne, avec son heure de fin', async () => {
		const e = await creer({ _status: 'draft', date: jour('2027-03-19'), fin: '22:30', titre: 'Essai à refaire' }, true)
		const { corps, statut } = await geste('/refaire', { date: jour('2027-04-16'), id: e.id })
		expect(statut).toBe(200)
		expect(await payload.findByID({ collection: 'evenements', draft: true, id: Number(corps.id) })).toMatchObject({
			date: jour('2027-04-16'),
			fin: '22:30',
			titre: 'Essai à refaire',
		})
	})
	test('deux brouillons du même nom n’auront pas la même adresse', async () => {
		const [a, b] = [
			await creer({ _status: 'draft', date: jour('2027-08-05'), titre: 'Nuit jumelle' }, true),
			await creer({ _status: 'draft', date: jour('2027-08-12'), titre: 'Nuit jumelle' }, true),
		]
		for (const { id } of [a, b]) await payload.update({ collection: 'evenements', data: { _status: 'published' }, id })
		expect(a.adresse).not.toBe(b.adresse)
	})
	test('revenir avant la mise en ligne ne casse pas l’adresse déjà partagée', async () => {
		const e = await creer({ _status: 'draft', date: jour('2027-09-03'), titre: 'Premier nom' }, true)
		const { docs } = await payload.findVersions({ collection: 'evenements', where: { parent: { equals: e.id } } })
		await payload.update({
			collection: 'evenements',
			data: { _status: 'published', titre: 'Second nom' },
			id: e.id,
		})
		await geste('/remettre', { id: e.id, slug: 'evenements', version: docs[0].id })
		const remise = await payload.update({ collection: 'evenements', data: { _status: 'published' }, id: e.id })
		expect(remise).toMatchObject({ adresse: 'second-nom-septembre-2027', titre: 'Premier nom' })
	})
	test('une soirée supprimée attend à la corbeille, et ne se voit plus', async () => {
		const e = await creer({ date: jour('2027-10-01'), titre: 'Soirée jetée' })
		await payload.update({ collection: 'evenements', data: { deletedAt: new Date().toISOString() }, id: e.id })
		const chercher = (trash: boolean) =>
			payload.count({ collection: 'evenements', trash, where: { id: { equals: e.id } } })
		expect((await chercher(false)).totalDocs).toBe(0)
		expect((await chercher(true)).totalDocs).toBe(1)
	})
	test('revenir à une version : en brouillon, sans toucher à ce que voient les clients', async () => {
		const e = await creer({ date: jour('2027-06-04'), resume: 'Le premier texte', titre: 'Soirée des versions' })
		await payload.update({ collection: 'evenements', data: { resume: 'Le second texte' }, id: e.id })
		const { docs } = await payload.findVersions({
			collection: 'evenements',
			sort: 'createdAt',
			where: { parent: { equals: e.id } },
		})
		const lire = (draft: boolean) => payload.findByID({ collection: 'evenements', draft, id: e.id })
		expect((await geste('/remettre', { id: e.id, slug: 'evenements', version: docs[0].id })).statut).toBe(200)
		expect(await lire(true)).toMatchObject({ _status: 'draft', resume: 'Le premier texte' })
		expect(await lire(false)).toMatchObject({ _status: 'published', resume: 'Le second texte' })
		// la version d'une autre fiche, ou n'importe quoi
		expect((await geste('/remettre', { id: 1, slug: 'evenements', version: docs[0].id })).statut).toBe(404)
		expect((await geste('/remettre', { slug: 'equipe', version: 1 })).statut).toBe(400)
	})
	test('un brouillon vide, vieux d’un jour, s’efface tout seul ; celui qu’on a commencé, jamais', async () => {
		const vide = await creer({ _status: 'draft' }, true)
		const recent = await creer({ _status: 'draft' }, true)
		const commence = await creer({ _status: 'draft' }, true)
		// comme l'enregistrement automatique : ce qu'on tape n'entre que dans les versions
		await payload.update({
			autosave: true,
			collection: 'evenements',
			data: { resume: 'À finir demain', titre: 'Nuit à finir' },
			draft: true,
			id: commence.id,
		})
		// un jour et un texte, mais pas encore de nom : c'est déjà du travail
		const sansNom = await creer({ _status: 'draft', date: jour('2027-05-02') }, true)
		for (const { id } of [vide, commence, sansNom])
			await (payload.db as unknown as PostgresAdapter).drizzle.execute(
				sql`WITH v AS (UPDATE _evenements_v SET version_updated_at = now() - interval '2 days', updated_at = now() - interval '2 days' WHERE parent_id = ${id}) UPDATE evenements SET updated_at = now() - interval '2 days' WHERE id = ${id}`
			)
		await creer({ date: jour('2027-05-01'), titre: 'Autre soirée' })
		const reste = await payload.find({
			collection: 'evenements',
			draft: true,
			sort: 'id',
			where: { id: { in: [vide.id, recent.id, commence.id, sansNom.id] } },
		})
		expect(reste.docs.map(d => d.id)).toEqual([recent.id, commence.id, sansNom.id])
		expect(reste.docs[1].titre).toBe('Nuit à finir')
	})
})

describe('les pages', () => {
	test('revenir en arrière ne change rien en ligne avant relecture', async () => {
		const lire = (draft = false) => payload.findGlobal({ draft, slug: 'reservation' })
		const avant = await lire()
		const { docs } = await payload.findGlobalVersions({ limit: 1, slug: 'reservation' })
		await payload.updateGlobal({
			data: { ...avant, _status: 'published', titre: 'Un autre titre' },
			slug: 'reservation',
		})
		expect((await geste('/remettre', { slug: 'reservation', version: docs[0].id })).statut).toBe(200)
		expect((await lire()).titre).toBe('Un autre titre')
		expect((await lire(true)).titre).toBe(avant.titre)
	})
	test('un duel, lui, revient aussitôt', async () => {
		const lire = async () => (await payload.findGlobal({ slug: 'battle-cocktails' })).motsSerie
		await payload.updateGlobal({ data: { motsSerie: 'avant' }, slug: 'battle-cocktails' })
		const { docs } = await payload.findGlobalVersions({ limit: 1, slug: 'battle-cocktails', sort: '-updatedAt' })
		await payload.updateGlobal({ data: { motsSerie: 'après' }, slug: 'battle-cocktails' })
		await geste('/remettre', { slug: 'battle-cocktails', version: docs[0].id })
		expect(await lire()).toBe('avant')
	})
	test('remettre un duel garde les points comptés au bar', async () => {
		const lire = () => payload.findGlobal({ slug: 'battle-cocktails' })
		const versions = () =>
			payload.findGlobalVersions({ limit: 5, slug: 'battle-cocktails', sort: '-updatedAt' }).then(v => v.docs)
		// un réglage annulé : les verres servis entre-temps comptent toujours
		await payload.updateGlobal({ data: { motsSerie: 'un' }, slug: 'battle-cocktails' })
		const [avant] = await versions()
		await payload.updateGlobal({ data: { motsSerie: 'deux' }, slug: 'battle-cocktails' })
		await geste('/point', { cote: 'gauche', duel: 'cocktails', plus: 47 })
		const compte = (await lire()).gauche?.points
		await geste('/remettre', { slug: 'battle-cocktails', version: avant.id })
		expect(await lire()).toMatchObject({ gauche: { points: compte }, motsSerie: 'un' })
		// un nouveau duel lancé par erreur : l'ancien revient avec ses points
		await geste('/point', { cote: 'gauche', duel: 'cocktails', plus: 3 })
		const ancien = (await lire()).gauche
		await geste('/nouveau-duel', { duel: 'cocktails', gagnant: 'droite', nom: 'Erreur' })
		const [, fige] = await versions()
		await geste('/remettre', { slug: 'battle-cocktails', version: fige.id })
		expect((await lire()).gauche).toMatchObject({ nom: ancien?.nom, points: (compte ?? 0) + 3 })
	})
})

describe('les accès', () => {
	const donner = (password: string, prenom = 'Lou') =>
		payload.create({
			collection: 'equipe',
			data: { email: `${crypto.randomUUID()}@taverne.test`, password, prenom },
			req,
		})
	test('un mot de passe court est refusé, avec une phrase qui le dit', async () => {
		await expect(donner('neuf-lett')).rejects.toThrow('au moins 10 caractères')
		await expect(donner('dix-lettres-et-plus', ' ')).rejects.toThrow()
		expect((await donner('dix-lettres-et-plus')).prenom).toBe('Lou')
	})
	test('aucun lien de secours ne se fabrique', async () => {
		await expect(
			payload.forgotPassword({ collection: 'equipe', data: { email: 'x@taverne.test' }, req })
		).rejects.toThrow('nouveau mot de passe')
	})
	test('une fois le site ouvert, le premier venu ne crée pas de compte', async () => {
		process.env.SITE_OUVERT = '1'
		try {
			await expect(
				payload.create({
					collection: 'equipe',
					data: { email: 'premier@taverne.test', password: 'dix-lettres-et-plus', prenom: 'X' },
				})
			).rejects.toThrow('avant l’ouverture')
		} finally {
			delete process.env.SITE_OUVERT
		}
	})
})

describe('prévenir les clients', () => {
	test('une annonce s’allume, puis s’éteint sans rien laisser à la suivante', async () => {
		expect((await geste('/annonce', { active: true, texte: '  ' })).statut).toBe(400)
		await geste('/annonce', { active: true, jusquau: jour('2027-01-10'), texte: 'Complet samedi' })
		expect((await payload.findGlobal({ slug: 'pratique' })).annonce).toMatchObject({
			active: true,
			texte: 'Complet samedi',
		})
		await geste('/annonce', { active: false, texte: 'Complet samedi' })
		expect((await payload.findGlobal({ slug: 'pratique' })).annonce).toMatchObject({
			active: false,
			jusquau: null,
			lien: null,
			texte: null,
		})
	})
	test('fermer un jour passé est refusé ; fermer un soir de quiz le rappelle', async () => {
		const hier = new Date(Date.now() - 864e5).toISOString()
		expect((await geste('/fermeture', { du: hier, motif: 'x' })).corps.error).toContain('déjà passé')
		const quiz = await payload.create({
			collection: 'evenements',
			data: { _status: 'published', date: jour('2027-11-12'), genre: 'quiz', titre: 'Quiz de novembre' },
		})
		const { corps }: { corps: Record<string, unknown> } = await geste('/fermeture', {
			au: jour('2027-11-14'),
			du: jour('2027-11-11'),
			motif: 'Pont',
		})
		expect(corps.soirees).toEqual([{ id: quiz.id, titre: 'Quiz de novembre' }])
		const mise = (corps.exceptions as { id: string; motif: string }[]).find(e => e.motif === 'Pont')
		await geste('/rouvrir', { id: mise?.id })
	})
	test('fermer le second soir d’une soirée le rappelle aussi', async () => {
		const soiree = await payload.create({
			collection: 'evenements',
			data: { _status: 'published', autreDate: jour('2027-05-19'), date: jour('2027-05-12'), titre: 'En deux soirs' },
			req: await createLocalReq({ user: req.user ?? undefined }, payload),
		})
		const { corps } = await geste('/fermeture', { du: jour('2027-05-19'), motif: 'Travaux' })
		expect(corps.soirees).toEqual([{ id: soiree.id, titre: 'En deux soirs' }] as never)
		const { exceptions } = corps as unknown as { exceptions: { id: string }[] }
		await geste('/rouvrir', { id: exceptions.at(-1)?.id })
		await payload.delete({ collection: 'evenements', id: soiree.id })
	})
	test('fermer un jour, puis rouvrir, sans toucher aux horaires', async () => {
		const avant = await payload.findGlobal({ slug: 'pratique' })
		expect((await geste('/fermeture', { du: jour('2027-01-05'), motif: '' })).statut).toBe(400)
		expect((await geste('/fermeture', { au: jour('2027-01-01'), du: jour('2027-01-05'), motif: 'x' })).statut).toBe(400)
		const { corps } = await geste('/fermeture', { du: jour('2027-01-05'), motif: 'Inventaire' })
		const mise = (corps.exceptions as { id: string; motif: string }[]).find(e => e.motif === 'Inventaire')
		await geste('/rouvrir', { id: mise?.id })
		const apres = await payload.findGlobal({ slug: 'pratique' })
		expect(apres.exceptions).toEqual(avant.exceptions ?? [])
		expect(apres.horaires).toEqual(avant.horaires)
	})
})

test('une boisson garde son histoire : le texte d’origine revient, pas sa place ni « épuisé »', async () => {
	const sienne = () => createLocalReq({ user: req.user ?? undefined }, payload)
	const avant = await payload.findByID({ collection: 'produits', depth: 0, id: 30 })
	await payload.update({ collection: 'produits', data: { description: 'Effacé' }, id: 30, req: await sienne() })
	await payload.update({ collection: 'produits', data: { epuise: true, ordre: 42 }, id: 30, req: await sienne() })
	const { docs } = await payload.findVersions({
		collection: 'produits',
		sort: 'updatedAt',
		where: { parent: { equals: 30 } },
	})
	expect(docs[0].version.description).toBe(avant.description)
	expect((await geste('/remettre', { id: 30, slug: 'produits', version: docs[0].id })).statut).toBe(200)
	expect(await payload.findByID({ collection: 'produits', depth: 0, id: 30 })).toMatchObject({
		description: avant.description,
		epuise: true,
		ordre: 42,
	})
	await payload.update({
		collection: 'produits',
		data: { epuise: avant.epuise, ordre: avant.ordre },
		id: 30,
		req: await sienne(),
	})
	// la version d'une autre boisson n'est pas la sienne
	expect((await geste('/remettre', { id: 31, slug: 'produits', version: docs[0].id })).statut).toBe(404)
})

test('des heures inversées ne partent pas en ligne ; une vraie soirée, si', async () => {
	const { horaires } = await payload.findGlobal({ slug: 'pratique' })
	const poser = async (de: string, a: string) =>
		payload.updateGlobal({
			data: { horaires: { ...horaires, lundi: { a, de, ouvert: true } } },
			req: await createLocalReq({ user: req.user ?? undefined }, payload),
			slug: 'pratique',
		})
	await expect(poser('17h', '16h30')).rejects.toThrow()
	await expect(poser('18h', '12h')).rejects.toThrow()
	await expect(poser('', '')).rejects.toThrow()
	await expect(poser('18h', '')).rejects.toThrow()
	await poser('18h', '2h')
	await payload.updateGlobal({ data: { horaires }, slug: 'pratique' })
})

test('un jour exceptionnel « ouvert » demande ses heures, dans le bon sens', async () => {
	const poser = async (heures: { a?: string; de?: string }) =>
		payload.updateGlobal({
			data: { exceptions: [{ du: '2027-01-10T12:00:00.000Z', motif: 'Brunch', ouvert: true, ...heures }] },
			req: await createLocalReq({ user: req.user ?? undefined }, payload),
			slug: 'pratique',
		})
	await expect(poser({})).rejects.toThrow()
	await expect(poser({ a: '12h', de: '18h' })).rejects.toThrow()
	expect((await poser({ a: '15h', de: '11h' })).exceptions).toHaveLength(1)
	await payload.updateGlobal({ data: { exceptions: [] }, slug: 'pratique' })
})

test('on trouve une soirée ou une image sans se soucier des accents', async () => {
	const compter = async (mot: string) =>
		(await payload.count({ collection: 'evenements', where: { titre: { like: mot } } })).totalDocs
	const sans = await compter('decembre 2026')
	expect(sans).toBeGreaterThan(0)
	expect(await compter('Décembre 2026')).toBe(sans)
	expect(await compter('2026 DÉCEMBRE')).toBe(sans)
})

test('personne ne supprime son propre accès', async () => {
	const moi = Number(req.user?.id)
	const mien = await createLocalReq({ user: req.user ?? undefined }, payload)
	await expect(payload.delete({ collection: 'equipe', id: moi, req: mien })).rejects.toThrow('votre propre accès')
	expect((await payload.count({ collection: 'equipe', where: { id: { equals: moi } } })).totalDocs).toBe(1)
})

test('ranger un rayon garde l’ordre donné', async () => {
	const lire = async () =>
		(
			await payload.find({
				collection: 'produits',
				pagination: false,
				sort: 'ordre',
				where: { rayon: { equals: 'cocktails' } },
			})
		).docs.map(p => p.id)
	const voulu = (await lire()).toReversed()
	await geste('/ordre', { ids: voulu })
	expect(await lire()).toEqual(voulu)
	// deux rangements croisés : l'un des deux, jamais un mélange
	await Promise.all([geste('/ordre', { ids: voulu }), geste('/ordre', { ids: voulu.toReversed() })])
	expect([voulu.join(), voulu.toReversed().join()]).toContain((await lire()).join())
	expect((await geste('/ordre', { ids: ['1; DROP'] })).statut).toBe(400)
})
