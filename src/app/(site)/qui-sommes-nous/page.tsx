import Image from 'next/image'
import Bouton from '@/components/site/Bouton'
import Entete from '@/components/site/Entete'
import Etat from '@/components/site/Etat'
import Horaires from '@/components/site/Horaires'
import type { Decor } from '@/components/site/objets'
import Piece from '@/components/site/Piece'
import Prose, { Articles } from '@/components/site/Prose'
import Reveler from '@/components/site/Reveler'
import Titre from '@/components/site/Titre'
import { imageDe, page } from '@/lib/cms'
import { articles, blocs } from '@/lib/riche'
import { fiche } from '@/lib/seo'

export const generateMetadata = async () => {
	const doc = await page('qui-sommes-nous')
	return fiche('/qui-sommes-nous', doc, { image: doc.image, titre: doc.titre })
}

/** Les dessins de la taverne accompagnent les chapitres auxquels l'admin n'a pas donné d'image. */
const DESSINS = [
	{ height: 614, src: '/assets/dessins/nain.webp', width: 538 },
	{ height: 600, src: '/assets/dessins/fee.webp', width: 600 },
]

/** Un mobilier par chapitre, dans l'ordre. */
const MOBILIER: Decor[] = ['jeux', 'magie', 'bieres', 'crypte', 'pop']

export default async function QuiSommesNous() {
	const [doc, pratique, site] = await Promise.all([page('qui-sommes-nous'), page('pratique'), page('site')])
	const chapitres = doc.chapitres ?? []
	// Un premier chapitre sans titre présente la page : sa première phrase monte à côté du titre.
	const ouverture = chapitres[0] && !chapitres[0].titre?.trim() ? blocs(chapitres[0].texte) : []
	const suite = ouverture.length ? chapitres.slice(1) : chapitres
	const image = imageDe(doc.image)

	return (
		<main id="contenu" className="page" data-lieu="qui-sommes-nous">
			<Entete titre={doc.titre}>
				{ouverture[0] && <Prose liste={ouverture.slice(0, 1)} className="entete-phrase" />}
			</Entete>
			{(ouverture.length > 1 || image) && (
				<section className="bande">
					<Piece className="piece-etroite" decor="histoire">
						<div className="salle">
							{image && <Image {...image} sizes="(max-width: 899px) 86vw, 56rem" className="affiche-couchee" />}
							<Prose liste={ouverture.slice(1)} className="chapeau" />
						</div>
					</Piece>
				</section>
			)}
			{suite.map((c, i) => {
				const texte = blocs(c.texte)
				const dessin = articles(texte).length < 3 ? DESSINS[i] : undefined
				const photo = imageDe(c.image)
				// sans photo, un long chapitre prend toute la largeur
				const long = !c.infos && !photo && articles(texte).length > 2
				// une photo s'épingle à même la carte, en face de son titre ; le texte vient dans la pièce, dessous
				if (photo && !c.infos)
					return (
						<section key={c.id} className="bande bande-photo" data-partie={c.titre || undefined}>
							<Reveler className="epingle">
								<Titre vierge texte={c.titre} />
								<span className="pose pose-epinglee">
									<Image {...photo} sizes="(max-width: 899px) 84vw, 34rem" />
								</span>
							</Reveler>
							{texte.length > 0 && (
								<Piece
									angles={i % 2 ? 'carres' : 'ronds'}
									porte={i % 2 ? 0.7 : 0.3}
									decor={MOBILIER[i % MOBILIER.length]}
								>
									<div className="salle">
										<Articles liste={texte} />
									</div>
								</Piece>
							)}
						</section>
					)
				return (
					<section key={c.id} className="bande" data-partie={c.titre || undefined}>
						<Piece
							angles={i % 2 ? 'carres' : 'ronds'}
							porte={i % 2 ? 0.7 : 0.3}
							decor={MOBILIER[i % MOBILIER.length]}
							colonnes={long ? undefined : i % 2 ? '1fr 1fr' : '5fr 7fr'}
						>
							{!long && (
								<div className="salle salle-titre">
									<Titre texte={c.titre} />
									{c.infos ? (
										<>
											<Etat />
											<address className="adresse adresse-suite">
												{pratique.rue}
												<br />
												{pratique.codePostal} {pratique.ville}
											</address>
											<Prose liste={texte} />
											<div className="boutons">
												<Bouton plein lien="/reservation" texte={site.reserver} />
												<Bouton icone="lieu" lien={pratique.maps} texte="Venir à la taverne" />
											</div>
										</>
									) : (
										dessin && (
											<Image alt="" {...dessin} sizes="(max-width: 899px) 70vw, 24rem" className="dessin dessin-bas" />
										)
									)}
								</div>
							)}
							<div className="salle">
								{long && <Titre texte={c.titre} />}
								{c.infos ? <Horaires /> : long ? <Articles liste={texte} /> : <Prose liste={texte} />}
							</div>
						</Piece>
					</section>
				)
			})}
		</main>
	)
}
