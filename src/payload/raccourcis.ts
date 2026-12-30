import { type PostgresAdapter, sql } from '@payloadcms/db-postgres'
import type { Endpoint, GlobalSlug, PayloadRequest } from 'payload'
import { titrePour } from '../lib/agenda'
import { jourDe } from '../lib/horaires'
import { redater, redaterTexte } from '../lib/redater'
import { seul } from './ensemble'

/**
 * Les gestes du quotidien, en un appel : ajouter un point au duel, lancer un nouveau duel, refaire une soirée, annoncer
 * une fermeture, ranger un rayon. Réservés à l'équipe connectée ; l'accueil de l'admin s'en sert.
 */

const DUELS = { cocktails: 'battle-cocktails', mocktails: 'battle-mocktails' } as const
type Duel = keyof typeof DUELS
type Cote = 'gauche' | 'droite'

const estDuel = (v: unknown): v is Duel => typeof v === 'string' && v in DUELS
const estCote = (v: unknown): v is Cote => v === 'gauche' || v === 'droite'
const non = (error: string, status = 400) => Response.json({ error }, { status })

const geste = (
	path: string,
	faire: (corps: Record<string, unknown>, req: PayloadRequest) => Promise<Response>
): Endpoint => ({
	handler: async req => {
		if (!req.user) return non('Reconnectez-vous pour continuer.', 401)
		let corps: Record<string, unknown> = {}
		try {
			corps = ((await req.json?.()) ?? {}) as Record<string, unknown>
		} catch {
			return non('Demande illisible.')
		}
		return faire(corps, req)
	},
	method: 'post',
	path: `/taverne${path}`,
})

/**
 * Un point de plus ou de moins. Écrit d'un trait en base : deux personnes derrière le bar peuvent compter en même temps
 * sans s'effacer l'une l'autre, et l'historique ne se remplit pas d'une version par verre servi.
 */
const point = geste('/point', async ({ cote, duel, plus }, req) => {
	const n = Number(plus)
	if (!estDuel(duel) || !estCote(cote) || !Number.isInteger(n) || Math.abs(n) > 1000) return non('Demande inconnue.')
	const table = sql.raw(`"${DUELS[duel].replace('-', '_')}"`)
	const colonne = sql.raw(`"${cote}_points"`)
	const { rows } = await (req.payload.db as unknown as PostgresAdapter).drizzle.execute<{ points: string }>(
		sql`UPDATE ${table} SET ${colonne} = GREATEST(0, COALESCE(${colonne}, 0) + ${n}), "updated_at" = now() RETURNING ${colonne} AS points`
	)
	return rows[0] ? Response.json({ points: Number(rows[0].points) }) : non('Ce duel n’existe pas encore.', 404)
})

/** Les points comptés au bar n'entrent pas dans l'historique un par un : on les y range avant de changer le duel. */
async function figer(slug: (typeof DUELS)[Duel], req: PayloadRequest) {
	const { droite, gauche } = await req.payload.findGlobal({ depth: 0, req, slug })
	await req.payload.updateGlobal({ data: { droite, gauche }, req, slug })
	return { droite, gauche }
}

const nomDe = (c?: { nom?: string | null } | null) => c?.nom ?? ''
/** Le gagnant reste et gagne une étoile, le perdant laisse sa place, les compteurs repartent de zéro. */
const nouveauDuel = geste('/nouveau-duel', async ({ contre, duel, gagnant, image, ingredients, nom }, req) => {
	const nomPropre = String(nom ?? '').trim()
	if (!estDuel(duel) || !estCote(gagnant)) return non('Choisissez le gagnant.')
	if (!nomPropre) return non('Donnez un nom au nouveau venu.')
	const slug = DUELS[duel]
	const perdant: Cote = gagnant === 'gauche' ? 'droite' : 'gauche'
	const apres = await seul(slug, req, async () => {
		const la = await req.payload.findGlobal({ depth: 0, req, slug })
		// lancé deux fois, ou par deux personnes : le second parlait d'un duel qui n'est plus là
		if (Array.isArray(contre) && (contre[0] !== nomDe(la.gauche) || contre[1] !== nomDe(la.droite))) return null
		const avant = await figer(slug, req)
		return req.payload.updateGlobal({
			data: {
				[gagnant]: { ...avant[gagnant], etoiles: (avant[gagnant]?.etoiles ?? 0) + 1, points: 0 },
				[perdant]: {
					etoiles: 0,
					image: Number(image) || null,
					ingredients: String(ingredients ?? '').trim(),
					nom: nomPropre,
					points: 0,
				},
			},
			req,
			slug,
		})
	})
	if (!apres) return non('Ce duel a déjà changé. Rechargez la page pour voir le nouveau.', 409)
	return Response.json({ droite: apres.droite, gauche: apres.gauche })
})

/**
 * La même soirée à une autre date : tout est repris, sauf la date, l'adresse et la mise à la une. La date écrite dans le
 * texte suit. En brouillon.
 */
const refaire = geste('/refaire', async ({ date, id }, req) => {
	const jour = new Date(String(date ?? ''))
	if (Number.isNaN(jour.getTime())) return non('Choisissez une date.')
	const modele = await req.payload.findByID({
		collection: 'evenements',
		depth: 0,
		disableErrors: true,
		// telle qu'on la voit dans l'admin, changements pas encore en ligne compris
		draft: true,
		id: Number(id),
		req,
	})
	if (!modele) return non('Cette soirée n’existe plus.', 404)
	// un brouillon peut ne pas avoir encore de jour : son texte est repris tel quel
	const avant = modele.date ? new Date(modele.date) : jour
	const copie = await req.payload.create({
		collection: 'evenements',
		data: {
			affiche: modele.affiche,
			bouton: modele.bouton,
			date: jour.toISOString(),
			description: redaterTexte(modele.description, avant, jour),
			fin: modele.fin,
			genre: modele.genre,
			heure: modele.heure,
			resume: modele.resume && redater(modele.resume, avant, jour),
			titre: modele.titre && titrePour(modele.titre, jour),
		},
		draft: true,
		req,
	})
	return Response.json({ id: copie.id })
})

/** L'annonce en haut du site : on l'écrit, on l'allume, on l'éteint. */
const annonce = geste('/annonce', async ({ active, jusquau, texte }, req) => {
	const mots = String(texte ?? '').trim()
	if (active && !mots) return non('Écrivez d’abord ce que dit l’annonce.')
	if (active && jusquau && jourDe(String(jusquau)) < jourDe(new Date()))
		return non('Ce jour est déjà passé : personne ne verrait l’annonce.')
	const { annonce: apres } = await seul('pratique', req, async () => {
		const avant = await req.payload.findGlobal({ depth: 0, req, slug: 'pratique' })
		return req.payload.updateGlobal({
			data: {
				// enlevée, elle ne laisse rien : la prochaine n'héritera ni de sa date, ni de son lien
				annonce: active
					? { ...avant.annonce, active: true, jusquau: jusquau ? String(jusquau) : null, texte: mots }
					: { active: false, jusquau: null, lien: null, texte: null },
			},
			req,
			slug: 'pratique',
		})
	})
	return Response.json({ annonce: apres })
})

/** Fermé, ou des horaires différents, un ou plusieurs jours. */
const fermeture = geste('/fermeture', async ({ a, au, de, du, motif, ouvert }, req) => {
	const debut = new Date(String(du ?? ''))
	const fin = au ? new Date(String(au)) : null
	if (Number.isNaN(debut.getTime())) return non('Choisissez le jour.')
	if (fin && fin < debut) return non('La fin arrive avant le début.')
	if (jourDe(fin ?? debut) < jourDe(new Date())) return non('Ce jour est déjà passé. Vérifiez la date, et l’année.')
	const pourquoi = String(motif ?? '').trim()
	if (!pourquoi) return non('Dites pourquoi, en un mot : vacances, privatisation…')
	const { exceptions } = await seul('pratique', req, async () => {
		const avant = await req.payload.findGlobal({ depth: 0, req, slug: 'pratique' })
		return req.payload.updateGlobal({
			data: {
				exceptions: [
					...(avant.exceptions ?? []),
					{
						a: ouvert ? String(a ?? '') : null,
						au: fin?.toISOString() ?? null,
						de: ouvert ? String(de ?? '') : null,
						du: debut.toISOString(),
						motif: pourquoi,
						ouvert: Boolean(ouvert),
					},
				],
			},
			req,
			slug: 'pratique',
		})
	})
	// une soirée annoncée ces jours-là reste dans l'agenda : c'est à l'équipe de décider, on la prévient
	const autour = {
		greater_than_equal: new Date(debut.getTime() - 864e5).toISOString(),
		less_than_equal: new Date((fin ?? debut).getTime() + 864e5).toISOString(),
	}
	const { docs } = ouvert
		? { docs: [] }
		: await req.payload.find({
				collection: 'evenements',
				depth: 0,
				pagination: false,
				req,
				where: {
					_status: { equals: 'published' },
					or: [{ date: autour }, { autreDate: autour }],
				},
			})
	const pendant = docs.filter(d =>
		[d.date, d.autreDate].some(j => j && jourDe(j) >= jourDe(debut) && jourDe(j) <= jourDe(fin ?? debut))
	)
	return Response.json({ exceptions, soirees: pendant.map(({ id, titre }) => ({ id, titre })) })
})

/** Enlève une fermeture prévue. */
const rouvrir = geste('/rouvrir', async ({ id }, req) => {
	const { exceptions } = await seul('pratique', req, async () => {
		const avant = await req.payload.findGlobal({ depth: 0, req, slug: 'pratique' })
		return req.payload.updateGlobal({
			data: { exceptions: (avant.exceptions ?? []).filter(e => e.id !== id) },
			req,
			slug: 'pratique',
		})
	})
	return Response.json({ exceptions })
})

/** Le nouvel ordre d'un rayon de la carte, du premier au dernier. */
const ordre = geste('/ordre', async ({ ids }, req) => {
	if (!Array.isArray(ids) || ids.length > 200 || ids.some(i => !Number.isInteger(i))) return non('Demande inconnue.')
	if (!ids.length) return Response.json({ ok: true })
	// d'un trait, et sans toucher au reste de la fiche : ni deux rangements mêlés, ni un prix changé au même moment
	const rangs = sql.join(
		ids.map((id, i) => sql`(${id}::int, ${i}::int)`),
		sql`, `
	)
	await (req.payload.db as unknown as PostgresAdapter).drizzle.execute(
		sql`WITH rang AS (SELECT p.id, v.i FROM "produits" p JOIN (VALUES ${rangs}) AS v(id, i) ON v.id = p.id ORDER BY p.id FOR UPDATE OF p)
			UPDATE "produits" SET "ordre" = rang.i, "updated_at" = now() FROM rang WHERE "produits"."id" = rang.id`
	)
	return Response.json({ ok: true })
})

/**
 * Revenir à une version de l'historique, en brouillon : on la relit avant de la mettre en ligne. Le « Restaurer » de
 * Payload, lui, réécrit tout de suite la page que voient les clients.
 */
const remettre = geste('/remettre', async ({ id, slug, version }, req) => {
	const commun = { depth: 0, disableErrors: true, id: String(version), req } as const
	const { config } = req.payload
	if (id !== undefined) {
		if (slug === 'produits') {
			const v = await req.payload.findVersionByID({ ...commun, collection: slug })
			if (!v || Number(v.parent) !== Number(id)) return non('Cette version n’existe plus.', 404)
			// sa place dans le rayon et « épuisé » se changent d'un geste ailleurs : ils restent comme ils sont
			const { createdAt: _c, epuise: _e, id: _i, ordre: _o, updatedAt: _u, vu: _v, ...data } = v.version
			await req.payload.update({ collection: slug, data, id: Number(id), req })
			return Response.json({ ok: true })
		}
		if (slug !== 'evenements') return non('Demande inconnue.')
		const v = await req.payload.findVersionByID({ ...commun, collection: slug })
		if (!v || Number(v.parent) !== Number(id)) return non('Cette version n’existe plus.', 404)
		// l'adresse a pu être partagée depuis : elle ne revient pas en arrière
		const { adresse: _a, createdAt: _c, id: _i, updatedAt: _u, vu: _v, ...data } = v.version
		await req.payload.update({
			collection: slug,
			data: { ...data, _status: 'draft' },
			draft: true,
			id: Number(id),
			req,
		})
		return Response.json({ ok: true })
	}
	const page = config.globals.find(g => g.slug === slug)
	if (!page) return non('Demande inconnue.')
	const v = await req.payload.findGlobalVersionByID({ ...commun, slug: page.slug as 'accueil' })
	if (!v) return non('Cette version n’existe plus.', 404)
	const { createdAt: _c, id: _i, updatedAt: _u, vu: _v, ...data } = v.version as unknown as Record<string, unknown>
	// même duel : les points gagnés depuis restent. Autre duel : on range d'abord ceux de celui-ci.
	const duel = Object.values(DUELS).find(d => d === slug)
	const ecrire = async () => {
		if (duel) {
			const la = await figer(duel, req)
			const alors = data as typeof la
			if (la.gauche?.nom === alors.gauche?.nom && la.droite?.nom === alors.droite?.nom)
				for (const cote of ['gauche', 'droite'] as const) data[cote] = { ...alors[cote], points: la[cote]?.points ?? 0 }
		}
		// les duels et les horaires n'ont pas de brouillon : ils sont remis en ligne aussitôt
		const brouillon = Boolean(page.versions?.drafts)
		await req.payload.updateGlobal({
			data: brouillon ? { ...data, _status: 'draft' } : data,
			draft: brouillon,
			req,
			slug: page.slug as 'accueil',
		})
	}
	await seul(page.slug as GlobalSlug, req, ecrire)
	return Response.json({ ok: true })
})

export const raccourcis = [point, nouveauDuel, refaire, annonce, fermeture, rouvrir, ordre, remettre]
