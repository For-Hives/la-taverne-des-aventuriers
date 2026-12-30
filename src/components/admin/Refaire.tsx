'use client'
import { useRouter } from 'next/navigation'
import { useId, useState } from 'react'
import { appeler, messageDe } from './appeler'
import { annoncer } from './nouvelle'

/** « La même soirée, à une autre date » : on choisit le jour, la copie s'ouvre, prête à relire. */
export function Refaire({ id, mot = 'Refaire' }: { id: number; mot?: string }) {
	const [ouvert, setOuvert] = useState(false)
	const [date, setDate] = useState('')
	const [etat, setEtat] = useState<'attente' | 'envoi'>('attente')
	const [erreur, setErreur] = useState('')
	const champ = useId()
	const routeur = useRouter()

	if (!ouvert)
		return (
			<button type="button" className="lt-bouton lt-bouton--petit" onClick={() => setOuvert(true)}>
				{mot}
			</button>
		)
	// Pas de <form> : dans la fiche d'une soirée, il serait dans celui de Payload, et le navigateur n'en garde qu'un.
	const preparer = async () => {
		if (!date || etat === 'envoi') return
		setEtat('envoi')
		setErreur('')
		try {
			const { id: copie } = await appeler<{ id: number }>('/taverne/refaire', { date: `${date}T12:00:00.000Z`, id })
			annoncer('Voici la copie, à sa nouvelle date. Relisez, puis touchez « Mettre en ligne ».', true)
			routeur.push(`/admin/collections/evenements/${copie}`)
		} catch (err) {
			setErreur(messageDe(err))
			setEtat('attente')
		}
	}
	return (
		<div className="lt-refaire">
			<label htmlFor={champ}>Quel jour ?</label>
			<input
				id={champ}
				type="date"
				required
				value={date}
				onChange={e => setDate(e.target.value)}
				onKeyDown={e => {
					if (e.key !== 'Enter') return
					e.preventDefault()
					preparer()
				}}
			/>
			<button
				type="button"
				onClick={preparer}
				className="lt-bouton lt-bouton--plein lt-bouton--petit"
				disabled={!date || etat === 'envoi'}
			>
				{etat === 'envoi' ? 'Un instant…' : 'Préparer'}
			</button>
			<button type="button" className="lt-discret" onClick={() => setOuvert(false)}>
				Annuler
			</button>
			{erreur ? <p className="lt-erreur">{erreur}</p> : null}
		</div>
	)
}
