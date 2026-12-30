'use client'

import Bouton from '@/components/site/Bouton'
import Entete from '@/components/site/Entete'

/** Une page qui n'a pas pu se dessiner : on le dit, on propose de recommencer, le menu et le pied restent là. */
export default function Panne({ retry }: { error: unknown; retry: () => void }) {
	return (
		<main id="contenu" className="page page-perdue" data-lieu="foret">
			<Entete titre="*L*a chandelle s’est éteinte">
				<p className="entete-phrase">Cette page n’a pas pu s’ouvrir. Un nouvel essai suffit souvent.</p>
				<div className="boutons">
					<button type="button" className="bouton bouton-plein" onClick={() => retry()}>
						Réessayer
					</button>
					<Bouton lien="/" texte="Revenir à la taverne" />
				</div>
			</Entete>
		</main>
	)
}
