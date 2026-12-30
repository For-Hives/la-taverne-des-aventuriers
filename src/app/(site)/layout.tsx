import '@/app/styles/site.css'

import { GoogleAnalytics } from '@next/third-parties/google'
import type { Metadata, Viewport } from 'next'
import Script from 'next/script'
import type { ReactNode } from 'react'
import { polices } from '@/app/fonts'
import Annonce from '@/components/site/Annonce'
import Apercu from '@/components/site/Apercu'
import Etat from '@/components/site/Etat'
import Menu from '@/components/site/Menu'
import Pied from '@/components/site/Pied'
import CarteVivante from '@/experience/CarteVivante'
import { enApercu, estEntre, page } from '@/lib/cms'
import { jsonLd, laTaverne } from '@/lib/donnees-structurees'
import { NOM, SITE_URL, siteOuvert } from '@/lib/reglages'
import { robots } from '@/lib/seo'

/** Chaque page lit l'admin au moment où on la demande : une modification est en ligne tout de suite. */
export const dynamic = 'force-dynamic'

const icone = (taille: number) => ({
	sizes: `${taille}x${taille}`,
	type: 'image/png',
	url: `/assets/icons/favicon-${taille}x${taille}.png`,
})

export const generateMetadata = (): Metadata => ({
	applicationName: NOM,
	formatDetection: { address: false, email: false, telephone: false },
	icons: {
		apple: [icone(180)],
		icon: [{ type: 'image/svg+xml', url: '/assets/icons/favicon.svg' }, icone(32), icone(96), icone(192)],
		shortcut: '/favicon.ico',
	},
	manifest: '/assets/icons/manifest.json',
	metadataBase: new URL(SITE_URL),
	robots: robots(),
	title: NOM,
})

export const viewport: Viewport = { themeColor: '#e1c698' }

export default async function Racine({ children }: { children: ReactNode }) {
	if (!(await estEntre()))
		return (
			<html lang="fr">
				<body />
			</html>
		)
	const [site, pratique, apercu] = await Promise.all([page('site'), page('pratique'), enApercu()])
	return (
		<html lang="fr" className={polices}>
			<body>
				<a href="#contenu" className="evitement">
					Aller au contenu
				</a>
				<script
					type="application/ld+json"
					// « < » échappé par jsonLd
					dangerouslySetInnerHTML={{ __html: jsonLd(laTaverne(pratique)) }}
				/>
				<CarteVivante />
				<Annonce />
				<Menu entrees={site.menu ?? []} reserver={site.reserver || 'Réserver'} telephone={pratique.telephone}>
					<Etat />
				</Menu>
				{children}
				<Pied />
				{apercu && <Apercu />}
				{siteOuvert() && (
					<>
						<GoogleAnalytics gaId="G-237Y7E1JZW" />
						<Script
							src="https://umami.wadefade.fr/script.js"
							data-website-id="d1af4b0d-f3e6-4760-89d5-c40f2eaa646b"
							strategy="afterInteractive"
						/>
					</>
				)}
			</body>
		</html>
	)
}
