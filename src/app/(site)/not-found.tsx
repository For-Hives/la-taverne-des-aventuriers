import type { Metadata } from 'next'
import Bouton from '@/components/site/Bouton'
import Entete from '@/components/site/Entete'
import { estEntre, page } from '@/lib/cms'
import { NOM } from '@/lib/reglages'

export const metadata: Metadata = { robots: { follow: true, index: false }, title: `Page introuvable | ${NOM}` }

export default async function Introuvable() {
	if (!(await estEntre())) return null
	const { introuvable } = await page('site')
	return (
		<main id="contenu" className="page page-perdue" data-lieu="foret">
			<Entete titre={introuvable?.titre || '*C*ette pièce n’existe pas'}>
				{introuvable?.texte && <p className="entete-phrase">{introuvable.texte}</p>}
				<div className="boutons">
					<Bouton plein lien="/" texte={introuvable?.bouton || 'Revenir à la taverne'} />
					<Bouton lien="/plan-du-site" texte="Voir le plan" />
				</div>
			</Entete>
		</main>
	)
}
