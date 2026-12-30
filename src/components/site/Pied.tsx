import { page } from '@/lib/cms'
import { Lien } from './Bouton'
import Etat from './Etat'
import Icone from './Icone'
import Titre from './Titre'

/** Le bas de chaque page : les pas arrivent à la porte, et les liens se posent sous la taverne. */
export default async function Pied() {
	const [site, pratique] = await Promise.all([page('site'), page('pratique')])
	const reseaux = [
		{ icone: 'instagram', lien: pratique.instagram, nom: 'Instagram' },
		{ icone: 'facebook', lien: pratique.facebook, nom: 'Facebook' },
		{ icone: 'jeux', lien: pratique.myludo, nom: 'MyLudo' },
	] as const
	return (
		<footer className="pied" data-etape="pied" data-partie="Le pied de page">
			<div className="pied-corps">
				<div className="pied-lieu" data-vierge>
					<Etat />
					<address>
						{pratique.maps ? (
							<Lien lien={pratique.maps}>
								{pratique.rue}, {pratique.codePostal} {pratique.ville}
							</Lien>
						) : (
							`${pratique.rue}, ${pratique.codePostal} ${pratique.ville}`
						)}
					</address>
					{site.phrasePied && <p>{site.phrasePied}</p>}
				</div>
				<div className="pied-colonnes" data-vierge>
					{site.pied?.map(c => (
						<nav key={c.id} aria-label={c.titre}>
							<Titre className="pied-titre" texte={c.titre} />
							<ul>
								{c.liens?.map(l => (
									<li key={l.id}>{l.lien ? <Lien lien={l.lien}>{l.texte}</Lien> : l.texte}</li>
								))}
							</ul>
						</nav>
					))}
					<div>
						<Titre className="pied-titre" texte={site.titreReseaux} />
						<ul className="pied-reseaux">
							{reseaux.map(
								r =>
									r.lien && (
										<li key={r.nom}>
											<Lien lien={r.lien}>
												<Icone nom={r.icone} taille={26} />
												{r.nom}
											</Lien>
										</li>
									)
							)}
						</ul>
					</div>
				</div>
				<p className="pied-fin" data-vierge>
					© {new Date().getFullYear()} La Taverne des Aventuriers. Tous droits réservés. Site conçu et développé par{' '}
					<a href="https://andy-cinquin.fr/">Andy Cinquin</a>.
				</p>
			</div>
		</footer>
	)
}
