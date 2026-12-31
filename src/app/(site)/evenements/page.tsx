import Bouton from '@/components/site/Bouton'
import Chroniques from '@/components/site/Chroniques'
import Entete from '@/components/site/Entete'
import Piece from '@/components/site/Piece'
import Prose from '@/components/site/Prose'
import RendezVous from '@/components/site/RendezVous'
import { Affiche, Programme, Quete } from '@/components/site/Soiree'
import Titre from '@/components/site/Titre'
import { agenda, direDate, sansDate } from '@/lib/agenda'
import { page, soirees } from '@/lib/cms'
import { jourDe } from '@/lib/horaires'
import { lier } from '@/lib/lettres'
import { blocs } from '@/lib/riche'
import { fiche } from '@/lib/seo'
import { GENRES } from '@/payload/rayons'

export const generateMetadata = async () => {
	const doc = await page('agenda')
	return fiche('/evenements', doc, { titre: doc.titre })
}

export default async function Evenements() {
	const [doc, site, pratique, toutes] = await Promise.all([page('agenda'), page('site'), page('pratique'), soirees()])
	const { aVenir, passees, programme, une } = agenda(toutes, new Date())
	const [accroche, ...intro] = blocs(doc.intro)
	const suite = aVenir.filter(s => s !== une)
	const mot = site.mots?.voirSoiree

	return (
		<main id="contenu" className="page" data-lieu="evenements">
			<Entete titre={doc.titre}>{accroche && <Prose liste={[accroche]} className="entete-phrase" />}</Entete>

			{(une || programme) && (
				<section className="bande">
					<Titre vierge className="titre-bande" texte={doc.titreUne} />
					{une && (
						<Piece prete angles="ronds" className="piece-etroite" decor="quetes">
							<div className="salle">
								<Quete seule premiere soiree={une} mot={mot} />
							</div>
						</Piece>
					)}
					{programme && (
						<Piece prete={!une} angles="ronds" colonnes="3fr 2fr" decor="accueil">
							<Programme premiere={!une} soiree={programme} mot={mot} vide={suite.length ? '' : doc.vide} />
						</Piece>
					)}
				</section>
			)}

			{(suite.length > 0 || !(une || programme)) && (
				<section className="bande">
					<Titre vierge className="titre-bande" texte={doc.titreAvenir} />
					<Piece porte={0.3} className={suite.length < 5 ? 'piece-etroite' : ''} decor="monstres">
						<div className="salle">
							{suite.length === 1 ? (
								<Quete seule soiree={suite[0]} mot={mot} />
							) : suite.length ? (
								<div className="grille">
									{suite.map(s => (
										<Affiche key={s.id} soiree={s} />
									))}
								</div>
							) : (
								<>
									{doc.vide && <p className="accroche">{lier(doc.vide)}</p>}
									<div className="boutons">
										<Bouton plein icone="instagram" lien={pratique.instagram} texte="Suivre la taverne sur Instagram" />
									</div>
								</>
							)}
						</div>
					</Piece>
				</section>
			)}

			{intro.length > 0 && (
				<section className="bande">
					<Piece entree="est" className="piece-etroite" decor="figurines">
						<div className="salle">
							<Prose liste={intro} />
							<div className="boutons">
								<Bouton plein lien="/reservation" texte={site.reserver} />
								<Bouton icone="instagram" lien={pratique.instagram} texte="Instagram" />
							</div>
						</div>
					</Piece>
				</section>
			)}

			{passees.length > 0 && (
				<section className="bande" id="chroniques">
					<Titre vierge className="titre-bande" texte={doc.titrePassees} />
					<Piece angles="ronds" porte={0.7} decor="chroniques">
						<div className="salle">
							<Chroniques
								genres={GENRES.map(g => ({ nom: g.label, valeur: g.value }))}
								soirees={passees.map(s => ({
									adresse: s.adresse,
									affiche: s.affiche,
									genre: s.genre ?? 'autre',
									jour: jourDe(s.date),
									quand: direDate(s.date, { day: 'numeric', month: 'long', year: 'numeric' }),
									titre: sansDate(s.titre),
								}))}
							/>
						</div>
					</Piece>
					<div className="quetes-rendez-vous" data-vierge>
						<RendezVous />
					</div>
				</section>
			)}
		</main>
	)
}
