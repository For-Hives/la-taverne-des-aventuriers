import { direDate } from '@/lib/agenda'
import { page } from '@/lib/cms'
import { direPlage, jourDe, semaine } from '@/lib/horaires'

/** Les sept jours de la semaine, aujourd'hui en rouge, puis les fermetures exceptionnelles à venir. */
export default async function Horaires() {
	const pratique = await page('pratique')
	const aujourdhui = jourDe(new Date())
	const exceptions = (pratique.exceptions ?? []).filter(e => jourDe(e.au ?? e.du) >= aujourdhui)
	const jour = (d: string) => direDate(d, { day: 'numeric', month: 'long' })
	return (
		<>
			<table className="horaires">
				<caption className="muet">Horaires de la semaine</caption>
				<tbody>
					{semaine(pratique as never, new Date()).map(j => (
						<tr key={j.jour} data-aujourdhui={j.aujourdhui || undefined}>
							<th scope="row">{j.jour}</th>
							<td>
								{direPlage(j.plage)}
								{j.motif && <small> ({j.motif})</small>}
							</td>
						</tr>
					))}
				</tbody>
			</table>
			{exceptions.length > 0 && (
				<ul className="exceptions">
					{exceptions.map(e => (
						<li key={e.id}>
							<b>{e.au && jourDe(e.au) !== jourDe(e.du) ? `Du ${jour(e.du)} au ${jour(e.au)}` : `Le ${jour(e.du)}`}</b>{' '}
							: {direPlage(e).toLowerCase()} ({e.motif})
						</li>
					))}
				</ul>
			)}
		</>
	)
}
