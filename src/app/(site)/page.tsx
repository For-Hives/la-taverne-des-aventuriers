import Image from 'next/image'
import Bouton, { Lien } from '@/components/site/Bouton'
import Cire from '@/components/site/Cire'
import Piece from '@/components/site/Piece'
import Prose, { Articles } from '@/components/site/Prose'
import RendezVous from '@/components/site/RendezVous'
import Reveler from '@/components/site/Reveler'
import { Programme, Quete } from '@/components/site/Soiree'
import Titre from '@/components/site/Titre'
import { agenda, direDate } from '@/lib/agenda'
import { imageDe, page, soirees } from '@/lib/cms'
import { jsonLd, leSite } from '@/lib/donnees-structurees'
import { sansEtoiles } from '@/lib/lettres'
import { blocs, repartir } from '@/lib/riche'
import { fiche } from '@/lib/seo'

export const generateMetadata = async () => fiche('/', await page('accueil'))

export default async function Accueil() {
	const [accueil, site, toutes] = await Promise.all([page('accueil'), page('site'), soirees()])
	const { hero, histoire, soirees: quetes, venue } = accueil
	const { aVenir, programme } = agenda(toutes, new Date())
	const [prochaine, ...suite] = aVenir.slice(0, 3)
	const recit = blocs(histoire?.texte)
	// La première phrase ouvre l'histoire ; un texte d'un seul tenant reste entier au-dessous.
	const [accroche, ...histoireSuite] = recit.length > 1 ? recit : [null, ...recit]
	const conseils = repartir(blocs(venue?.texte))
	const imageHistoire = imageDe(histoire?.image)
	const imageVenue = imageDe(venue?.image)

	return (
		<main id="contenu">
			<script
				type="application/ld+json"
				// « < » échappé par jsonLd
				dangerouslySetInnerHTML={{ __html: jsonLd(leSite) }}
			/>
			<section data-etape="accueil" className="heros" data-partie="Haut de la page">
				<div className="heros-texte" data-vierge>
					<Cire>
						<Titre as="h1" className="heros-titre" texte={hero.titre} />
					</Cire>
					<Titre as="p" className="heros-accroche" texte={hero.accroche} />
					<div className="heros-boutons">
						<Bouton className="bouton-encre" {...hero.boutonPlein} />
						{hero.boutonSimple?.lien && (
							<Lien lien={hero.boutonSimple.lien} className="lien">
								{hero.boutonSimple.texte}
							</Lien>
						)}
					</div>
				</div>
			</section>

			<section data-etape="quetes" className="etape quetes" data-partie="Les prochaines soirées">
				<Reveler className="quetes-titre">
					<div data-vierge>
						<Titre texte={quetes?.titre} />
						{!prochaine && !programme && quetes?.vide && <p>{quetes.vide}</p>}
						{/* Petit écran : les soirées se suivent, leurs dates s'annoncent toutes ici. */}
						{suite.length > 0 && (
							<p className="quetes-dates">
								{aVenir.slice(0, 3).map(s => (
									<a key={s.id} href={`#${s.adresse}`}>
										<span className="muet">{sansEtoiles(s.titre)}, </span>
										{direDate(s.date, { weekday: 'short' }).replace('.', '')}
										<b>{direDate(s.date, { day: 'numeric' })}</b>
										{direDate(s.date, { month: 'short' }).replace('.', '')}
									</a>
								))}
							</p>
						)}
					</div>
				</Reveler>
				{prochaine ? (
					<Piece
						angles="ronds"
						porte={0.8}
						decor="accueil"
						colonnes={suite.length ? '1fr 1fr' : undefined}
						className={suite.length ? '' : 'piece-etroite'}
					>
						<div className="salle">
							<Quete seule={!suite.length} soiree={prochaine} mot={site.mots?.voirSoiree} />
						</div>
						{suite.length > 0 && (
							<div className="salle">
								<div className="quetes-suite">
									{suite.map(s => (
										<Quete key={s.id} breve soiree={s} mot={site.mots?.voirSoiree} />
									))}
								</div>
							</div>
						)}
					</Piece>
				) : (
					programme && (
						<Piece angles="ronds" porte={0.8} colonnes="3fr 2fr" decor="accueil">
							<Programme soiree={programme} mot={site.mots?.voirSoiree} vide={quetes?.vide} />
						</Piece>
					)
				)}
				<div className="quetes-rendez-vous" data-vierge>
					<RendezVous />
				</div>
				{quetes?.bouton?.lien && (
					<p className="quetes-toutes">
						<Bouton {...quetes.bouton} />
					</p>
				)}
			</section>

			<section data-etape="histoire" className="etape histoire" data-partie="L’histoire">
				<Piece entree="est" decor="histoire">
					<div className="salle histoire-titre">
						<Titre texte={histoire?.titre} />
						{accroche && <Prose className="accroche" liste={[accroche]} />}
						{imageHistoire && <Image {...imageHistoire} sizes="17rem" className="dessin" />}
					</div>
					<div className="salle">
						<Prose className="deux-colonnes" liste={histoireSuite.filter(b => b !== null)} />
						<div className="boutons">
							<Bouton plein {...histoire?.bouton} />
						</div>
					</div>
				</Piece>
			</section>

			<section data-etape="reservation" className="etape" data-partie="Préparer sa venue">
				<Piece colonnes="repeat(3, minmax(0, 1fr))" decor="jeux">
					<div className="salle">
						<Titre texte={venue?.titre} />
						{imageVenue && (
							<Image {...imageVenue} sizes="(max-width: 899px) 90vw, 30rem" className="dessin dessin-bas" />
						)}
					</div>
					{conseils.map((c, i) => (
						// biome-ignore lint/suspicious/noArrayIndexKey: les deux salles gardent leur place
						<div key={i} className="salle">
							<Articles liste={c} />
							{i === 1 && (
								<div className="boutons">
									<Bouton plein {...venue?.boutonPlein} />
									<Bouton {...venue?.boutonSimple} />
								</div>
							)}
						</div>
					))}
				</Piece>
			</section>
		</main>
	)
}
