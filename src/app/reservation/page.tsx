// app/reservation/page.tsx

import type { Metadata } from 'next'

import { getContactData } from '@/app/actions/services/getContactPageData.service'
import { getNavBarData } from '@/app/actions/services/getNavData.service'
import ContactElements from '@/components/Contact/ContactElementsSection.component'
import ReservationComponent from '@/components/Contact/Reservation.component'
import FooterComponent from '@/components/Global/Footer.component'
import Navbar from '@/components/Global/Navbar.component'
import MobileNavbar from '@/components/Global/NavbarMobile.component'
import { jsonLd } from '@/lib/json-ld'

export const revalidate = 10

/**
 * Generates metadata for reservation page
 */
export async function generateMetadata(): Promise<Metadata> {
	return {
		alternates: {
			canonical: 'https://latavernedesaventuriers.fr/reservation',
		},
		description:
			'Réservez votre table à La Taverne des Aventuriers. Bar à jeux médiéval idéal pour vos événements et soirées de groupe au centre de Nantes.',
		keywords: [
			'réservation bar nantes',
			'réserver groupe nantes',
			'bar jeux réservation',
			'event bar nantes',
			'réserver taverne aventuriers',
			'soirée groupe nantes',
			'réservation ludothèque',
			'organiser soirée nantes',
		],
		robots: {
			follow: true,
			index: true,
			'max-image-preview': 'large',
			'max-snippet': -1,
			'max-video-preview': -1,
		},
		title: 'Réservation | La Taverne des Aventuriers',
	}
}

export default async function Reservation() {
	const dataContact = await getContactData()
	const navItems = await getNavBarData()

	// Structured data for reservation page
	const structuredData = {
		'@context': 'https://schema.org',
		'@type': 'FoodEstablishment',
		acceptsReservations: true,
		address: {
			'@type': 'PostalAddress',
			addressCountry: 'FR',
			addressLocality: 'Nantes',
			postalCode: '44000',
			streetAddress: dataContact.address,
		},
		description: 'Bar à jeux médiéval-fantastique',
		hasMap: 'https://maps.app.goo.gl/2dFvnKAXgHZYDFu58',
		image: '/assets/images/LTDALogo.webp',
		name: 'La Taverne des Aventuriers',
		openingHours: [
			'Mo 17:00-00:00',
			'Tu Closed',
			'We 14:00-00:00',
			'Th 17:00-00:00',
			'Fr 17:00-02:00',
			'Sa 14:00-02:00',
			'Su 14:00-00:00',
		],
		priceRange: '€',
		publicAccess: true,
		servesCuisine: 'Bar à jeux',
		smokingAllowed: false,
		url: 'https://latavernedesaventuriers.fr',
	}

	return (
		<>
			<script
				type="application/ld+json"
				dangerouslySetInnerHTML={{
					__html: jsonLd(structuredData),
				}}
			/>
			{/* SEO H1 heading - visually hidden but present for search engines */}
			<h1 className="sr-only">Réservation - Bar à Jeux La Taverne des Aventuriers à Nantes</h1>

			<div className="flex min-h-screen w-full flex-col items-center">
				<Navbar navItems={navItems} />
				<MobileNavbar navItems={navItems} />

				<div className="mask-custom bg-background-image absolute bottom-0 left-0 h-[125vh] w-full -translate-y-[70vh] transform opacity-75"></div>

				<div className="relative container mx-auto mt-48 max-w-7xl px-4 sm:px-6 lg:px-8 2xl:mt-72">
					<div className="flex flex-col items-center justify-center gap-24 lg:gap-32">
						<div className="w-full">
							<ReservationComponent />
						</div>

						<div className="w-full pb-16">
							<ContactElements data={dataContact} />
						</div>
					</div>
				</div>

				<FooterComponent />
			</div>
		</>
	)
}
