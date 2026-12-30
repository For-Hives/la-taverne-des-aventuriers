import type { Pratique, Produit } from '@/payload-types'
import { deuxPrix, JOURS } from '../payload/rayons'
import { debutDe, finDe, sansDate } from './agenda'
import type { Soiree } from './cms'
import { jourDe } from './horaires'
import { abreger, sansEtoiles } from './lettres'
import { absolue, NOM, SITE_URL } from './reglages'

/** Ce que Google lit : le bar, ses horaires et ses soirées, toujours tirés de l'admin. */

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
const TAVERNE = `${SITE_URL}/#taverne`

/** `<` échappé : un texte de l'admin contenant « </script> » ne peut pas fermer la balise. */
export const jsonLd = (donnees: unknown): string => JSON.stringify(donnees).replace(/</g, '\\u003c')

const adresse = (p: Pratique) => ({
	'@type': 'PostalAddress',
	addressCountry: 'FR',
	addressLocality: p.ville,
	postalCode: p.codePostal,
	streetAddress: p.rue,
})

export const laTaverne = (p: Pratique) => ({
	'@context': 'https://schema.org',
	'@id': TAVERNE,
	'@type': ['BarOrPub', 'EntertainmentBusiness'],
	acceptsReservations: true,
	address: adresse(p),
	description:
		'Bar à jeux médiéval-fantastique au cœur de Nantes : plus de 90 jeux de société, des cocktails et des soirées toutes les semaines.',
	email: p.email || undefined,
	geo: { '@type': 'GeoCoordinates', latitude: 47.2127234, longitude: -1.5555402 },
	hasMap: p.maps || undefined,
	hasMenu: absolue('/carte'),
	image: [absolue('/assets/images/og-image.jpg'), absolue('/assets/images/taverne-interieur.webp')],
	logo: absolue('/assets/images/LTDALogo.webp'),
	name: NOM,
	openingHoursSpecification: JOURS.flatMap((jour, i) => {
		const h = p.horaires?.[jour]
		return h?.ouvert && h.de && h.a
			? [{ '@type': 'OpeningHoursSpecification', closes: h.a, dayOfWeek: DAYS[i], opens: h.de }]
			: []
	}),
	potentialAction: { '@type': 'ReserveAction', target: absolue('/reservation') },
	priceRange: '€',
	sameAs: [p.facebook, p.instagram, p.myludo].filter(Boolean),
	specialOpeningHoursSpecification: p.exceptions?.map(e => ({
		'@type': 'OpeningHoursSpecification',
		closes: e.ouvert && e.a ? e.a : '00:00',
		opens: e.ouvert && e.de ? e.de : '00:00',
		validFrom: jourDe(e.du),
		validThrough: jourDe(e.au ?? e.du),
	})),
	telephone: p.telephone ? `+33${p.telephone.replace(/\D/g, '').replace(/^0/, '')}` : undefined,
	url: SITE_URL,
})

/** Une fiche par date : jouée deux soirs, une soirée compte deux fois pour Google. */
export const laSoiree = (s: Soiree, p: Pratique) =>
	[s.date, s.autreDate]
		.filter(d => d !== null)
		.map(date => ({
			'@context': 'https://schema.org',
			'@type': 'SocialEvent',
			description: abreger(s.resume || sansEtoiles(s.titre), 300),
			endDate: s.heure && s.fin ? finDe({ ...s, date }) : undefined,
			eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
			eventStatus: 'https://schema.org/EventScheduled',
			image: s.affiche ? [...new Set([s.affiche, s.partage ?? s.affiche].map(i => absolue(i.src)))] : undefined,
			location: { '@id': TAVERNE, '@type': 'BarOrPub', address: adresse(p), name: NOM },
			name: sansEtoiles(sansDate(s.titre)),
			organizer: { '@id': TAVERNE, '@type': 'BarOrPub', name: NOM, url: SITE_URL },
			startDate: debutDe({ ...s, date }),
			url: absolue(`/evenements/${s.adresse}`),
		}))

const prixDe = (p: Produit) => {
	const mesures = deuxPrix(p.rayon)
	const offre = (price: number, name?: string) => ({ '@type': 'Offer', name, price, priceCurrency: 'EUR' })
	return mesures && p.prixGrand ? [offre(p.prix, mesures[0]), offre(p.prixGrand, mesures[1])] : offre(p.prix)
}

/** Le nom que Google écrit au-dessus de l'adresse. */
export const leSite = {
	'@context': 'https://schema.org',
	'@id': `${SITE_URL}/#site`,
	'@type': 'WebSite',
	inLanguage: 'fr',
	name: NOM,
	publisher: { '@id': TAVERNE },
	url: `${SITE_URL}/`,
}

/** La carte, rayon par rayon, avec les prix de l'admin. */
export const laCarte = (rayons: { nom: string; produits: Produit[] }[]) => ({
	'@context': 'https://schema.org',
	'@id': `${absolue('/carte')}#carte`,
	'@type': 'Menu',
	hasMenuSection: rayons.map(({ nom, produits }) => ({
		'@type': 'MenuSection',
		hasMenuItem: produits.map(p => ({
			'@type': 'MenuItem',
			description: p.description?.trim() || undefined,
			name: p.nom,
			offers: p.epuise ? undefined : prixDe(p),
		})),
		name: nom,
	})),
	inLanguage: 'fr',
	name: `La carte de ${NOM}`,
	url: absolue('/carte'),
})

export const filAriane = (chemin: [string, string][]) => ({
	'@context': 'https://schema.org',
	'@type': 'BreadcrumbList',
	itemListElement: chemin.map(([name, url], i) => ({
		'@type': 'ListItem',
		item: absolue(url),
		name,
		position: i + 1,
	})),
})
