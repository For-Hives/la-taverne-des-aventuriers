import { notFound } from 'next/navigation'
import Bouton from '@/components/site/Bouton'
import Entete from '@/components/site/Entete'
import Etat from '@/components/site/Etat'
import Piece from '@/components/site/Piece'
import Prose from '@/components/site/Prose'
import { Affiche, Quete } from '@/components/site/Soiree'
import Titre from '@/components/site/Titre'
import { agenda } from '@/lib/agenda'
import { page, soirees } from '@/lib/cms'
import { filAriane, jsonLd } from '@/lib/donnees-structurees'
import { lier, sansEtoiles } from '@/lib/lettres'
import { fiche } from '@/lib/seo'
import { GENRES } from '@/payload/rayons'

type Props = { params: Promise<{ genre: string }> }

/** Un rendez-vous qui revient (quiz, loup-garou…) : ce que c'est, la prochaine date, et toutes celles d'avant. */
async function rendezVous(params: Props['params']) {
	const { genre } = await params
	const g = GENRES.find(x => x.value === genre)
	if (!g || !('page' in g)) return null
	const siennes = (await soirees()).filter(s => s.genre === genre)
	const presentation = (await page('agenda')).rendezVous?.[g.value]
	return { ...agenda(siennes, new Date()), presentation, titre: presentation?.titre || g.page }
}

export async function generateMetadata({ params }: Props) {
	const r = await rendezVous(params)
	if (!r) return {}
	return fiche(`/soirees/${(await params).genre}`, r.presentation ?? {}, {
		image: [...r.aVenir, ...r.passees].find(s => s.partage)?.partage,
		titre: r.titre,
	})
}

export default async function RendezVous({ params }: Props) {
	const r = await rendezVous(params)
	if (!r) notFound()
	const [liste, site, pratique] = await Promise.all([page('agenda'), page('site'), page('pratique')])
	const { aVenir, passees, presentation, titre } = r
	const [prochaine, ...suite] = aVenir

	return (
		<main id="contenu" className="page" data-lieu="evenements">
			<script
				type="application/ld+json"
				// « < » échappé par jsonLd
				dangerouslySetInnerHTML={{
					__html: jsonLd(
						filAriane([
							['Accueil', '/'],
							['Événements', '/evenements'],
							[sansEtoiles(titre), `/soirees/${(await params).genre}`],
						])
					),
				}}
			/>
			<Entete titre={titre} retour={{ lien: '/evenements', texte: site.mots?.toutAgenda || 'Tout l’agenda' }}>
				<Etat />
			</Entete>

			<section className="bande">
				<Piece prete angles="ronds" className="piece-etroite" decor="figurines">
					<div className="salle fiche">
						{prochaine && <Quete seule titre="h2" soiree={prochaine} mot={site.mots?.voirSoiree} />}
						<Prose texte={presentation?.texte} />
						{!prochaine && (
							<>
								{liste.vide && <p className="accroche programme-suite">{lier(liste.vide)}</p>}
								<div className="boutons">
									<Bouton plein lien="/reservation" texte={site.reserver} />
									<Bouton icone="instagram" lien={pratique.instagram} texte="Instagram" />
								</div>
							</>
						)}
					</div>
				</Piece>
			</section>

			{[
				{ soirees: suite, titre: liste.titreAvenir },
				{ soirees: passees, titre: liste.titrePassees },
			].map(
				(l, i) =>
					l.soirees.length > 0 && (
						<section key={l.titre} className="bande">
							<Titre vierge className="titre-bande" texte={l.titre} />
							<Piece porte={i ? 0.7 : 0.3} angles={i ? 'carres' : 'ronds'} decor={i ? 'chroniques' : 'monstres'}>
								<div className="salle">
									<div className="grille grille-six">
										{l.soirees.map(s => (
											<Affiche key={s.id} soiree={s} />
										))}
									</div>
								</div>
							</Piece>
						</section>
					)
			)}
		</main>
	)
}
