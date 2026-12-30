import 'server-only'
import config from '@payload-config'
import { cookies, headers } from 'next/headers'
import { getPayload, type Where } from 'payload'
import { cache } from 'react'
import type { Config, Evenement, Media, Produit } from '@/payload-types'
import { lireHeure } from '@/utils/heure'
import { COOKIE, empreinte } from './portier'
import { siteOuvert } from './reglages'

/**
 * Tout ce que le site lit dans l'admin. L'API locale ne vérifie aucun droit : c'est ici qu'un brouillon est écarté, sauf
 * dans l'aperçu de l'admin, où il faut être connecté.
 */

type Globals = Config['globals']
const base = cache(() => getPayload({ config }))

/** L'admin montre la page à côté des champs : `?apercu=1` (l'en-tête vient de proxy.ts, jamais du visiteur). */
export const enApercu = cache(async (): Promise<boolean> => {
	const h = await headers()
	if (h.get('x-apercu') !== '1') return false
	const { user } = await (await base()).auth({ headers: h })
	return Boolean(user)
})

/** Le visiteur peut-il lire le site ? proxy.ts a déjà fermé la porte ; ceci couvre la page « introuvable » de Next. */
export const estEntre = cache(async (): Promise<boolean> => {
	const motDePasse = process.env.SITE_PASSWORD
	if (siteOuvert()) return true
	if (!motDePasse) return process.env.NODE_ENV !== 'production'
	return (await cookies()).get(COOKIE)?.value === (await empreinte(motDePasse))
})

export const page = cache(async <S extends keyof Globals>(slug: S): Promise<Globals[S]> => {
	const [payload, draft] = await Promise.all([base(), enApercu()])
	return (await payload.findGlobal({ depth: 1, draft, slug })) as Globals[S]
})

export type Image = { alt: string; height: number; src: string; width: number }
/** Une image de l'admin, prête pour next/image. */
export const imageDe = (m?: number | Media | null): Image | null =>
	m && typeof m === 'object' && m.url
		? { alt: m.description, height: m.height ?? 1000, src: m.url, width: m.width ?? 1000 }
		: null

/** La même, au format des réseaux (1200 × 630). */
export const partageDe = (m?: number | Media | null): Image | null => {
	const image = imageDe(m)
	const { height, url, width } = (typeof m === 'object' && m?.sizes?.partage) || {}
	return image && url && height && width ? { alt: image.alt, height, src: url, width } : image
}

export type Soiree = Pick<Evenement, 'id' | 'titre' | 'date' | 'genre' | 'updatedAt'> & {
	adresse: string
	affiche: Image | null
	aLaUne: boolean
	autreDate: string | null
	fin: string | null
	heure: string | null
	/** son affiche au format des réseaux */
	partage: Image | null
	resume: string
}
const soiree = (e: Partial<Evenement> & Pick<Evenement, 'id' | 'titre' | 'date' | 'updatedAt'>): Soiree => ({
	adresse: e.adresse ?? '',
	affiche: imageDe(e.affiche),
	aLaUne: Boolean(e.aLaUne),
	autreDate: e.autreDate ?? null,
	date: e.date,
	fin: lireHeure(e.fin),
	genre: e.genre ?? 'autre',
	heure: lireHeure(e.heure),
	id: e.id,
	partage: partageDe(e.affiche),
	resume: e.resume ?? '',
	titre: e.titre,
	updatedAt: e.updatedAt,
})
const enLigne = (apercu: boolean, where: Where = {}): Where =>
	apercu ? where : { and: [{ _status: { equals: 'published' } }, where] }

/**
 * Toutes les soirées en ligne, de la plus récente à la plus ancienne, sans leur long texte. Dans l'aperçu aussi : une
 * soirée retirée qu'on y verrait encore ferait croire que « Retirer du site » n'a pas marché.
 */
export const soirees = cache(async (): Promise<Soiree[]> => {
	const payload = await base()
	const { docs } = await payload.find({
		collection: 'evenements',
		depth: 1,
		pagination: false,
		select: {
			adresse: true,
			affiche: true,
			aLaUne: true,
			autreDate: true,
			date: true,
			fin: true,
			genre: true,
			heure: true,
			resume: true,
			titre: true,
			updatedAt: true,
		},
		sort: '-date',
		where: enLigne(false, { adresse: { exists: true }, date: { exists: true } }),
	})
	return docs.map(soiree)
})

export const evenement = cache(async (adresse: string): Promise<(Soiree & { doc: Evenement }) | null> => {
	const [payload, draft] = await Promise.all([base(), enApercu()])
	const { docs } = await payload.find({
		collection: 'evenements',
		depth: 1,
		draft,
		limit: 1,
		where: enLigne(draft, { adresse: { equals: adresse } }),
	})
	return docs[0] ? { ...soiree(docs[0]), doc: docs[0] } : null
})

export const produits = cache(async (): Promise<Produit[]> => {
	const payload = await base()
	const { docs } = await payload.find({
		collection: 'produits',
		depth: 1,
		pagination: false,
		sort: ['ordre', 'nom'],
		where: { cache: { not_equals: true } },
	})
	return docs
})
