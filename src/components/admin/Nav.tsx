'use client'
import { useAuth } from '@payloadcms/ui'
import { usePathname } from 'next/navigation'

/** En tête du menu : les deux écrans faits pour la taverne. */
export function LiensDuJour() {
	const ici = usePathname()
	return (
		<div className="lt-nav">
			{[
				['/admin', 'Ma taverne'],
				['/admin/carte-et-prix', 'La carte et les prix'],
				['/admin/aide', 'Besoin d’aide ?'],
			].map(([href, nom]) => (
				<a key={href} href={href} aria-current={ici === href ? 'page' : undefined}>
					{nom}
				</a>
			))}
		</div>
	)
}

export function LiensUtiles() {
	const { user } = useAuth()
	return user ? (
		<a className="lt-voir" href="/" target="_blank" rel="noreferrer">
			Voir le site ↗
		</a>
	) : null
}
