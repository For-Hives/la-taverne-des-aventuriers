import Image from 'next/image'
import type { ReactNode } from 'react'
import { Lien } from './Bouton'
import Icone from './Icone'
import Titre from './Titre'

/** Le haut d'une page, posé à même la carte : le titre d'un côté, le lieu dessiné de l'autre. */
export default function Entete({
	children,
	dessin,
	retour,
	titre,
}: {
	children?: ReactNode
	/** un dessin en face du titre, là où la carte ne montre rien */
	dessin?: { height: number; src: string; width: number }
	retour?: { lien: string; texte: string }
	titre?: string | null
}) {
	return (
		<header className="entete" data-partie="Haut de la page">
			<div className="entete-texte" data-vierge>
				{retour && (
					<Lien lien={retour.lien} className="retour">
						<Icone nom="fleche" taille={16} />
						{retour.texte}
					</Lien>
				)}
				<Titre as="h1" className="titre-page" texte={titre} />
				{children}
			</div>
			{dessin && (
				<Image {...dessin} alt="" preload sizes="(max-width: 899px) 78vw, 34rem" className="dessin entete-dessin" />
			)}
		</header>
	)
}
