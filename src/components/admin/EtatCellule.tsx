import type { DefaultServerCellComponentProps } from 'payload'

/** Dans la liste des soirées : ce que voit un client, pas l'état d'un document. */
export async function EtatCellule({ payload, rowData, viewType }: DefaultServerCellComponentProps) {
	if (viewType === 'trash') return <span className="lt-statut">À la corbeille</span>
	let mot = 'En ligne'
	if (rowData._status !== 'published') {
		// la fiche rangée est-elle, elle, en ligne ? Ce qu'on voit ici n'en est peut-être que la suite
		const { totalDocs } = await payload.count({
			collection: 'evenements',
			where: { _status: { equals: 'published' }, id: { equals: rowData.id } },
		})
		mot = totalDocs ? 'En ligne, changements à publier' : 'Pas sur le site'
	}
	return <span className={`lt-statut${mot === 'En ligne' ? ' vert' : ''}`}>{mot}</span>
}

/** « 8,50 € », et le grand prix à côté quand il y en a un. */
export const PrixCellule = ({ rowData }: DefaultServerCellComponentProps) =>
	[rowData.prix, rowData.prixGrand]
		.filter(p => typeof p === 'number')
		.map(p => `${p.toLocaleString('fr-FR', { minimumFractionDigits: p % 1 ? 2 : 0 })} €`)
		.join(' / ')

export const EpuiseCellule = ({ rowData }: DefaultServerCellComponentProps) =>
	rowData.epuise ? <span className="lt-statut">Épuisé</span> : null
