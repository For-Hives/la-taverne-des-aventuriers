import { page } from '@/lib/cms'
import { jourDe } from '@/lib/horaires'
import { Lien } from './Bouton'
import Icone from './Icone'

/** Le ruban d'annonce, tant que l'admin l'a allumé et que son dernier jour n'est pas passé. */
export default async function Annonce() {
	const { annonce } = await page('pratique')
	if (!annonce?.active || !annonce.texte) return null
	if (annonce.jusquau && jourDe(annonce.jusquau) < jourDe(new Date())) return null
	return (
		<aside aria-label="Annonce" className="annonce">
			{annonce.lien ? (
				<Lien lien={annonce.lien}>
					{annonce.texte}
					<Icone nom="fleche" taille={15} />
				</Lien>
			) : (
				annonce.texte
			)}
		</aside>
	)
}
