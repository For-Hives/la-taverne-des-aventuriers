import { page } from '@/lib/cms'
import { etatDe } from '@/lib/horaires'
import { direHeure } from '@/utils/heure'

/** « Ouvert maintenant, jusqu'à minuit » : calculé à l'heure de Nantes, avec les fermetures notées dans l'admin. */
export default async function Etat({ className = '' }: { className?: string }) {
	const [pratique, site] = await Promise.all([page('pratique'), page('site')])
	const { ferme, motif, ouvert, prochaine } = etatDe(pratique as never, new Date())
	return (
		<p className={`etat ${className}`} data-ouvert={ouvert || undefined}>
			<b>{ouvert ? site.mots?.ouvert : site.mots?.ferme}</b>
			<span>
				{ouvert && ferme && `jusqu’à ${direHeure(ferme)}`}
				{!ouvert && motif && `${motif}. `}
				{!ouvert &&
					prochaine &&
					`${motif ? 'Réouverture' : 'Ouverture'} ${prochaine.quand} à ${direHeure(prochaine.heure)}`}
			</span>
		</p>
	)
}
