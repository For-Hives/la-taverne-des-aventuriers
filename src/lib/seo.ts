import type { Metadata } from 'next'
import type { Media } from '@/payload-types'
import { type Image, partageDe } from './cms'
import { abreger, avecFin, sansEtoiles } from './lettres'
import { absolue, NOM, siteOuvert } from './reglages'

export const PARTAGE = {
	alt: `${NOM}, bar à jeux à Nantes`,
	height: 630,
	url: '/assets/images/og-image.jpg',
	width: 1200,
}

export const robots = (): Metadata['robots'] =>
	siteOuvert()
		? {
				follow: true,
				googleBot: {
					follow: true,
					index: true,
					'max-image-preview': 'large',
					'max-snippet': -1,
					'max-video-preview': -1,
				},
				index: true,
			}
		: { follow: false, index: false, nocache: true }

/** Google coupe vers 60 signes : un long titre se passe du nom du bar, que Google écrit déjà au-dessus. */
const avecMarque = (nom: string) => {
	const complet = `${nom} | ${NOM}`
	return complet.length > 60 ? abreger(nom, 60) : complet
}

type Fiche = {
	seoDescription?: string | null
	seoImage?: number | Media | null
	seoTitre?: string | null
}
/** Titre, description, adresse canonique et image de partage d'une page, avec un repli pour chaque champ laissé vide. */
export function fiche(
	chemin: string,
	doc: Fiche,
	repli: {
		description?: string
		/** ce qui suit le nom dans l'onglet et sur Google, de la plus complète à la plus courte : une ville, une date */
		fins?: string[]
		image?: Image | number | Media | null
		titre?: string | null
		type?: 'article' | 'website'
	} = {}
): Metadata {
	const nom = sansEtoiles(repli.titre)
	// une soirée porte déjà son nom, sa ville et sa date : la marque, en plus, serait coupée
	const court = repli.fins ? avecFin(nom, repli.fins) : nom && avecMarque(nom)
	const title = doc.seoTitre?.trim() || court || NOM
	const description = abreger(
		doc.seoDescription?.trim() ||
			repli.description ||
			'Bar à jeux médiéval-fantastique à Nantes : plus de 90 jeux de société, des cocktails et des soirées toutes les semaines.'
	)
	const image =
		partageDe(doc.seoImage) ??
		(repli.image && typeof repli.image === 'object' && 'src' in repli.image ? repli.image : partageDe(repli.image))
	const images = [image ? { alt: image.alt, height: image.height, url: image.src, width: image.width } : PARTAGE]
	return {
		alternates: { canonical: absolue(chemin) },
		description,
		openGraph: {
			description,
			images,
			locale: 'fr_FR',
			siteName: NOM,
			title,
			type: repli.type ?? 'website',
			url: absolue(chemin),
		},
		robots: robots(),
		title,
		twitter: { card: 'summary_large_image', description, images: images.map(i => i.url), title },
	}
}
