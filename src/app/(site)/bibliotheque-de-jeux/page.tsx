import Image from 'next/image'
import Bouton from '@/components/site/Bouton'
import Entete from '@/components/site/Entete'
import Piece from '@/components/site/Piece'
import Prose from '@/components/site/Prose'
import Reveler from '@/components/site/Reveler'
import { Encre, Resume } from '@/components/site/Soiree'
import Titre from '@/components/site/Titre'
import { imageDe, page } from '@/lib/cms'
import { couperJeu } from '@/lib/produits'
import { blocs } from '@/lib/riche'
import { fiche } from '@/lib/seo'

export const generateMetadata = async () => {
	const doc = await page('ludotheque')
	return fiche('/bibliotheque-de-jeux', doc, { titre: doc.titre })
}

export default async function Ludotheque() {
	const doc = await page('ludotheque')
	const { myludo } = doc
	const intro = blocs(doc.intro)
	const photo = imageDe(myludo?.image)

	return (
		<main id="contenu" className="page" data-lieu="ludotheque">
			<Entete titre={doc.titre}>
				<Bouton plein lien={myludo?.bouton?.lien} texte={myludo?.bouton?.texte} />
			</Entete>

			{intro.length > 0 && (
				<section className="bande">
					<Piece prete className="piece-etroite" porte={0.7} decor="bibliotheque">
						<div className="salle">
							<Prose liste={intro} className="chapeau" />
						</div>
					</Piece>
				</section>
			)}

			<section className="bande" data-partie="Coups de cœur">
				<h2 className="titre titre-bande" data-vierge>
					<Encre texte={doc.titreJeux} />
				</h2>
				{doc.jeux?.map((jeu, i) => {
					const image = imageDe(jeu.image)
					const { reperes, texte } = couperJeu(jeu.nom, jeu.texte ?? '')
					return (
						<Reveler key={jeu.id} className={i % 2 ? 'jeu jeu-inverse' : 'jeu'}>
							{image && (
								<Image
									{...image}
									sizes="(max-width: 899px) 84vw, 36rem"
									className="pose"
									data-cote={i % 2 ? 'est' : undefined}
								/>
							)}
							<div className="jeu-texte" data-vierge>
								<h3 className="titre titre-salle">
									<Encre texte={jeu.nom} />
								</h3>
								{reperes.length > 0 && (
									<dl className="reperes">
										{reperes.map(([nom, valeur]) => (
											<div key={nom}>
												<dt>{nom}</dt>
												<dd>{valeur}</dd>
											</div>
										))}
									</dl>
								)}
								<div className="prose">
									<Resume texte={texte} />
								</div>
								<div className="boutons">
									<Bouton lien={jeu.lien} texte={jeu.bouton} suite={jeu.nom} />
								</div>
							</div>
						</Reveler>
					)
				})}
			</section>

			<section className="bande" data-partie="Toute la collection">
				<Piece entree="est" colonnes="1fr 1fr" decor="pop">
					<div className="salle">
						<Titre texte={myludo?.titre} />
						{myludo?.texte && <Resume texte={myludo.texte} />}
						<div className="boutons">
							<Bouton plein lien={myludo?.bouton?.lien} texte={myludo?.bouton?.texte} />
						</div>
					</div>
					{photo && (
						<div className="salle">
							<Image {...photo} sizes="(max-width: 899px) 86vw, 38rem" className="affiche-entiere" />
						</div>
					)}
				</Piece>
			</section>
		</main>
	)
}
