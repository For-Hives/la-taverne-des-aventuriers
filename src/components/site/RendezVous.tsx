import { GENRES } from '@/payload/rayons'
import { Lien } from './Bouton'

/** « Nos rendez-vous : » et un lien vers la page de chacun. */
export default function RendezVous() {
	return (
		<p className="rendez-vous">
			<span>Nos rendez-vous :</span>
			{GENRES.map(
				g =>
					'page' in g && (
						<Lien key={g.value} lien={`/soirees/${g.value}`} className="lien">
							{g.label}
						</Lien>
					)
			)}
		</p>
	)
}
