'use client'
import { useState } from 'react'
import { appeler, messageDe } from './appeler'
import { annoncer } from './nouvelle'

export function Remettre(props: {
	direct: boolean
	fiche: string
	id?: number
	/** images d'aujourd'hui qui n'étaient pas encore là à ce moment */
	images: number
	slug: string
	version: number | string
}) {
	const { direct, fiche, images, ...corps } = props
	const [sur, setSur] = useState(false)
	const [envoi, setEnvoi] = useState(false)
	const [erreur, setErreur] = useState('')
	if (!sur)
		return (
			<button type="button" className="lt-bouton lt-bouton--petit" onClick={() => setSur(true)}>
				Remettre
			</button>
		)
	return (
		<div className="lt-certain">
			<span>
				Tout revient à ce moment.{' '}
				{images ? (
					<b>
						{images > 1 ? `Les ${images} images choisies depuis s’en vont` : 'L’image choisie depuis s’en va'} aussi.
					</b>
				) : (
					'Une image supprimée depuis ne revient pas.'
				)}
			</span>
			<button
				type="button"
				className="lt-bouton lt-bouton--plein lt-bouton--petit"
				disabled={envoi}
				onClick={async () => {
					setEnvoi(true)
					setErreur('')
					try {
						await appeler('/taverne/remettre', corps)
						annoncer(
							direct
								? 'C’est remis, et déjà en ligne.'
								: 'C’est remis ici, mais pas encore sur le site. Relisez, puis touchez « Mettre en ligne ».',
							!direct
						)
						window.location.assign(fiche)
					} catch (e) {
						setErreur(messageDe(e))
						setEnvoi(false)
					}
				}}
			>
				{envoi ? 'Un instant…' : 'Oui, remettre'}
			</button>
			<button type="button" className="lt-discret" onClick={() => setSur(false)}>
				Annuler
			</button>
			{erreur ? <p className="lt-erreur">{erreur}</p> : null}
		</div>
	)
}
