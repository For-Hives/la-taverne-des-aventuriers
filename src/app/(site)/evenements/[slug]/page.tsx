import Image from 'next/image'
import { notFound } from 'next/navigation'
import Bouton from '@/components/site/Bouton'
import Entete from '@/components/site/Entete'
import Piece from '@/components/site/Piece'
import Prose from '@/components/site/Prose'
import { Affiche, DateSoiree, Resume } from '@/components/site/Soiree'
import Titre from '@/components/site/Titre'
import { agenda, dateLongue, direDate, sansDate } from '@/lib/agenda'
import { evenement, page, soirees } from '@/lib/cms'
import { filAriane, jsonLd, laSoiree } from '@/lib/donnees-structurees'
import { sansEtoiles } from '@/lib/lettres'
import { enTexte } from '@/lib/riche'
import { fiche } from '@/lib/seo'
import { GENRES } from '@/payload/rayons'

/** Le résumé des affiches reprend souvent les premières phrases du texte : inutile de le lire deux fois de suite. */
const repete = (resume: string, texte: string) => {
	const plat = (t: string) => t.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')
	const debut = plat(resume).slice(0, 60)
	return debut.length > 20 && plat(texte).includes(debut)
}

const majuscule = (t: string) => t.charAt(0).toUpperCase() + t.slice(1)

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props) {
	const soiree = await evenement((await params).slug)
	if (!soiree?.date) return {}
	const { doc } = soiree
	const programme = soiree.genre === 'programme'
	const dire = (month: 'long' | 'short') =>
		direDate(soiree.date, { day: programme ? undefined : 'numeric', month, year: 'numeric' })
	const quand = dire('long')
	return fiche(
		`/evenements/${soiree.adresse}`,
		{},
		{
			description: `${majuscule(programme ? quand : dateLongue(soiree.date))} à Nantes. ${soiree.resume || enTexte(doc.description)}`,
			fins: [` à Nantes, ${quand}`, ` à Nantes, ${dire('short')}`, `, ${quand}`, `, ${dire('short')}`],
			image: doc.affiche,
			titre: programme ? 'Programme des soirées' : sansDate(sansEtoiles(soiree.titre)),
			type: 'article',
		}
	)
}

export default async function Soiree({ params }: Props) {
	const soiree = await evenement((await params).slug)
	if (!soiree) notFound()
	// l'aperçu d'une soirée qu'on est en train d'écrire
	if (!soiree.date)
		return (
			<main id="contenu" className="page" data-lieu="evenement">
				<Entete titre={soiree.titre}>
					<p className="entete-phrase">Choisissez un jour : la page de la soirée s’affichera ici.</p>
				</Entete>
			</main>
		)
	const [site, liste, pratique] = await Promise.all([page('site'), page('agenda'), page('pratique')])
	const toutes = await soirees()
	const { aVenir, passees } = agenda(toutes, new Date())
	const { affiche, doc } = soiree
	const resume = repete(soiree.resume, enTexte(doc.description)) ? '' : soiree.resume
	const estProgramme = soiree.genre === 'programme'
	const passee = passees.some(s => s.id === soiree.id)
	const couchee = affiche !== null && affiche.width > affiche.height
	const debout = couchee ? null : affiche
	const genre = GENRES.find(g => g.value === soiree.genre)
	const rendezVous = genre && 'page' in genre ? genre : null
	// celles du même genre d'abord : qui arrive sur le loup-garou de novembre cherche le prochain
	const reste = (liste: typeof toutes) =>
		liste
			.filter(s => s.genre !== 'programme' && s.id !== soiree.id)
			.sort((a, b) => Number(b.genre === soiree.genre) - Number(a.genre === soiree.genre))
	const suivantes = reste(aVenir)
	const autres = (suivantes.length ? suivantes : reste(passees)).slice(0, 6)

	return (
		<main id="contenu" className="page" data-lieu="evenement">
			{/* sans heure, c'est une annonce (un nouveau cocktail), pas un rendez-vous */}
			{!estProgramme && soiree.heure && (
				<script
					type="application/ld+json"
					// « < » échappé par jsonLd
					dangerouslySetInnerHTML={{ __html: jsonLd(laSoiree(soiree, pratique)) }}
				/>
			)}
			<script
				type="application/ld+json"
				// « < » échappé par jsonLd
				dangerouslySetInnerHTML={{
					__html: jsonLd(
						filAriane([
							['Accueil', '/'],
							['Événements', '/evenements'],
							[sansEtoiles(soiree.titre), `/evenements/${soiree.adresse}`],
						])
					),
				}}
			/>
			<Entete
				titre={sansDate(soiree.titre)}
				retour={{ lien: '/evenements', texte: site.mots?.toutAgenda || 'Tout l’agenda' }}
			>
				<p className="entete-date">
					{estProgramme ? direDate(soiree.date, { month: 'long', year: 'numeric' }) : dateLongue(soiree.date)}
				</p>
			</Entete>

			<section className="bande">
				{couchee && affiche && (
					<Piece prete angles="ronds" porte={0.75} decor="monstres">
						<div className="salle">
							<Image
								{...affiche}
								preload
								fetchPriority="high"
								sizes="(max-width: 899px) 92vw, 78rem"
								className="affiche-couchee"
							/>
						</div>
					</Piece>
				)}
				<Piece
					prete
					angles={couchee ? 'carres' : 'ronds'}
					porte={couchee ? 0.3 : 0.75}
					decor="quetes"
					colonnes={debout ? '5fr 7fr' : undefined}
					className={debout ? '' : 'piece-etroite'}
				>
					{debout && (
						<div className="salle">
							<Image
								{...debout}
								preload
								fetchPriority="high"
								sizes="(max-width: 899px) 86vw, 32rem"
								className="affiche-entiere"
							/>
						</div>
					)}
					<div className="salle fiche">
						{!estProgramme && (
							<div className="fiche-date">
								<DateSoiree annee soiree={soiree} />
								{passee && <p className="cachet">Quête accomplie</p>}
							</div>
						)}
						{resume && (
							<div className="fiche-resume">
								<Resume texte={resume} />
							</div>
						)}
						<Prose texte={doc.description} />
						<div className="boutons">
							{!passee && !estProgramme && (
								<>
									<Bouton
										plein
										lien={doc.bouton?.lien || '/reservation'}
										texte={doc.bouton?.texte || site.reserver || 'Réserver'}
									/>
									<a href={`/evenements/${soiree.adresse}/calendrier.ics`} className="bouton" download>
										Ajouter à mon calendrier
									</a>
								</>
							)}
							{(passee || estProgramme) && (
								<Bouton plein lien="/evenements" texte={site.mots?.toutAgenda || 'Tout l’agenda'} />
							)}
							{rendezVous && (
								<Bouton
									lien={`/soirees/${rendezVous.value}`}
									texte={sansEtoiles(liste.rendezVous?.[rendezVous.value]?.titre || rendezVous.page)}
								/>
							)}
						</div>
					</div>
				</Piece>
			</section>

			{autres.length > 0 && (
				<section className="bande">
					<Titre vierge className="titre-bande" texte={suivantes.length ? liste.titreAvenir : liste.titrePassees} />
					<Piece porte={0.3} decor="chroniques">
						<div className="salle">
							<div className="grille grille-six">
								{autres.map(s => (
									<Affiche key={s.id} soiree={s} />
								))}
							</div>
						</div>
					</Piece>
				</section>
			)}
		</main>
	)
}
