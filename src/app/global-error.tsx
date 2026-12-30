'use client'

import '@/app/styles/papier.css'
import '@/app/styles/base.css'
import './(entree)/entrer/entrer.css'
import { polices } from '@/app/fonts'
import Titre from '@/components/site/Titre'

/** Le dernier recours, quand même l'admin ne répond plus : rien ici ne se lit en base, l'adresse du bar comprise. */
export default function PanneGenerale({ retry }: { error: unknown; retry: () => void }) {
	return (
		<html lang="fr" className={polices}>
			<body>
				<title>La Taverne des Aventuriers</title>
				<main className="porte-close">
					<div className="porte-feuille">
						<Titre as="h1" texte="*L*a chandelle s’est éteinte" />
						<p>Le site revient dans un instant. La taverne, elle, vous attend au 13 rue Kervégan, à Nantes.</p>
						<button type="button" className="bouton bouton-plein" onClick={() => retry()}>
							Réessayer
						</button>
					</div>
				</main>
			</body>
		</html>
	)
}
