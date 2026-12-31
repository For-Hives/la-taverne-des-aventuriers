import Image from 'next/image'
import { Lien } from '@/components/site/Bouton'
import Entete from '@/components/site/Entete'
import Etat from '@/components/site/Etat'
import Icone from '@/components/site/Icone'
import Piece from '@/components/site/Piece'
import { Articles } from '@/components/site/Prose'
import { imageDe, page } from '@/lib/cms'
import { blocs, repartir } from '@/lib/riche'
import { fiche } from '@/lib/seo'

export const generateMetadata = async () => {
	const doc = await page('reservation')
	return fiche('/reservation', doc, { image: doc.image, titre: doc.titre })
}

export default async function Reservation() {
	const [doc, pratique] = await Promise.all([page('reservation'), page('pratique')])
	const portes = [
		{ detail: 'En message privé', icone: 'instagram', lien: pratique.instagram, texte: doc.boutonInstagram },
		{ detail: 'Sur Messenger', icone: 'facebook', lien: pratique.facebook, texte: doc.boutonFacebook },
		{
			detail: pratique.telephone,
			icone: 'telephone',
			lien: pratique.telephone && `tel:${pratique.telephone.replace(/\s/g, '')}`,
			texte: doc.boutonTelephone,
		},
	] as const
	const conseils = repartir(blocs(doc.texte), 0)
	const image = imageDe(doc.image)

	return (
		<main id="contenu" className="page" data-lieu="reservation">
			<Entete titre={doc.titre}>
				<Etat />
				<p className="entete-adresse">
					Bar à jeux, {pratique.rue}, {pratique.ville}
				</p>
			</Entete>
			<section className="bande" data-partie="Les façons de réserver">
				<Piece angles="ronds" colonnes="repeat(3, minmax(0, 1fr))" className="portes" decor="accueil">
					{portes.map(
						p =>
							p.lien &&
							p.texte && (
								<div key={p.icone} className="salle porte">
									<Lien lien={p.lien}>
										<Icone nom={p.icone} taille={58} />
										<span className="porte-detail">{p.detail}</span>
										<b className="bouton bouton-plein">{p.texte}</b>
									</Lien>
								</div>
							)
					)}
				</Piece>
			</section>
			<section className="bande" data-partie="La page">
				<Piece entree="est" colonnes="1fr 1fr" decor="conseils">
					{conseils.map((c, i) => (
						// biome-ignore lint/suspicious/noArrayIndexKey: les deux salles gardent leur place
						<div key={i} className="salle">
							<Articles liste={c} />
							{i === 1 && image && <Image {...image} sizes="30rem" className="dessin dessin-bas" />}
						</div>
					))}
				</Piece>
			</section>
		</main>
	)
}
