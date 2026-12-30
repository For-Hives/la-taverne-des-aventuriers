import { DefaultTemplate } from '@payloadcms/next/templates'
import { redirect } from 'next/navigation'
import type { AdminViewServerProps } from 'payload'
import { TouteLaCarte } from './CartePrixClient'

/** Toute la carte sur un écran : on change un prix, on barre une bière épuisée, on range un rayon. */
export async function CartePrix({ initPageResult, params, searchParams }: AdminViewServerProps) {
	const { locale, permissions, req, visibleEntities } = initPageResult
	if (!req.user) redirect('/admin/login?redirect=/admin/carte-et-prix')
	const { docs } = await req.payload.find({
		collection: 'produits',
		depth: 0,
		limit: 0,
		pagination: false,
		sort: 'ordre',
	})
	return (
		<DefaultTemplate
			i18n={req.i18n}
			locale={locale}
			params={params}
			payload={req.payload}
			permissions={permissions}
			searchParams={searchParams}
			user={req.user}
			visibleEntities={visibleEntities}
		>
			<div className="lt-accueil gutter--left gutter--right">
				<header className="lt-tete">
					<div>
						<h1>La carte et les prix</h1>
						<p>Changez un prix, passez au suivant : c’est enregistré et en ligne dès que vous quittez la case.</p>
					</div>
					<a className="lt-bouton" href="/carte" target="_blank" rel="noreferrer">
						Voir la carte ↗
					</a>
				</header>
				<TouteLaCarte produits={docs} />
			</div>
		</DefaultTemplate>
	)
}
