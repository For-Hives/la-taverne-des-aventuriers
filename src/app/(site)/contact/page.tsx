import Image from 'next/image'
import Bouton, { Lien } from '@/components/site/Bouton'
import Entete from '@/components/site/Entete'
import Etat from '@/components/site/Etat'
import Horaires from '@/components/site/Horaires'
import Icone from '@/components/site/Icone'
import Piece from '@/components/site/Piece'
import Prose from '@/components/site/Prose'
import Titre from '@/components/site/Titre'
import { imageDe, page } from '@/lib/cms'
import { fiche } from '@/lib/seo'

export const generateMetadata = async () => {
	const doc = await page('contact')
	return fiche('/contact', doc, { titre: doc.titre })
}

export default async function Contact() {
	const [doc, pratique] = await Promise.all([page('contact'), page('pratique')])
	const image = imageDe(doc.image)
	const plan = imageDe(doc.plan)
	const voies = [
		{
			icone: 'telephone',
			lien: pratique.telephone && `tel:${pratique.telephone.replace(/\s/g, '')}`,
			texte: pratique.telephone,
		},
		{ icone: 'courrier', lien: pratique.email && `mailto:${pratique.email}`, texte: pratique.email },
		{ icone: 'instagram', lien: pratique.instagram, texte: 'Instagram' },
		{ icone: 'facebook', lien: pratique.facebook, texte: 'Facebook' },
	] as const

	return (
		<main id="contenu" className="page" data-lieu="contact">
			<Entete titre={doc.titre}>
				<Etat />
			</Entete>
			<section className="bande" data-partie="Les petits titres">
				<Piece angles="ronds" colonnes="1fr 1fr" porte={0.28} decor="horaires">
					<div className="salle" data-partie="Horaires de la semaine">
						<Titre className="titre-salle" texte={doc.titreHoraires} />
						<Horaires />
					</div>
					<div className="salle" data-partie="Adresse et contact">
						<Titre className="titre-salle" texte={doc.titreAdresse} />
						<address className="adresse">
							{pratique.rue}
							<br />
							{pratique.codePostal} {pratique.ville}
						</address>
						<div data-partie="Venir à la taverne">
							<Prose texte={doc.acces} />
						</div>
						<div className="boutons">
							<Bouton plein icone="lieu" lien={pratique.maps} texte={doc.boutonMaps} />
						</div>
					</div>
				</Piece>
			</section>
			<section className="bande">
				<Piece entree="est" colonnes="7fr 5fr" decor="ecrire">
					<div className="salle">
						<Titre className="titre-salle" texte={doc.titreEcrire} />
						<ul className="voies" data-partie="Réseaux">
							{voies.map(v => {
								const [nom, domaine] = (v.texte ?? '').split('@')
								return (
									v.lien && (
										<li key={v.icone}>
											<Lien lien={v.lien}>
												<Icone nom={v.icone} taille={28} />
												{/* une adresse trop longue se coupe après l'arobase, pas au milieu d'un mot */}
												<span>
													{nom}
													{domaine && (
														<>
															@<wbr />
															{domaine}
														</>
													)}
												</span>
											</Lien>
										</li>
									)
								)
							})}
						</ul>
						<Prose texte={doc.texte} />
					</div>
					<div className="salle salle-dessin">
						{image && <Image {...image} sizes="(max-width: 899px) 80vw, 30rem" className="dessin" />}
						{plan && <Image {...plan} sizes="(max-width: 899px) 70vw, 24rem" className="dessin" />}
					</div>
				</Piece>
			</section>
		</main>
	)
}
