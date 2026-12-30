import '@/app/styles/papier.css'
import '@/app/styles/base.css'
import './entrer/entrer.css'

import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import { polices } from '@/app/fonts'

export const metadata: Metadata = {
	icons: '/assets/icons/favicon.svg',
	robots: { follow: false, index: false },
	title: 'Entrer | La Taverne des Aventuriers',
}

export default function Racine({ children }: { children: ReactNode }) {
	return (
		<html lang="fr" className={polices}>
			<body>{children}</body>
		</html>
	)
}
