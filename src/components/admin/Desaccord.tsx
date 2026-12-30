'use client'
import { useDoutes } from './doutes'

/** Sous le jour et l'heure : une date déjà passée, ou un texte qui parle encore d'une autre. */
export function Desaccord() {
	const { ferme, passee, texte } = useDoutes()
	return (
		<>
			{passee ? (
				<p className="lt-alerte" role="status">
					Le <b>{passee}</b> est déjà passé. Vérifiez le jour.
				</p>
			) : null}
			{ferme.map(f => (
				<p key={f} className="lt-alerte" role="status">
					{f} Vérifiez le jour et l’heure.
				</p>
			))}
			{texte.length ? (
				<p className="lt-alerte" role="status">
					Le texte plus bas dit encore <b>{texte.join(', ')}</b>. Corrigez-le avant de mettre en ligne.
				</p>
			) : null}
		</>
	)
}

/** Sous l'affiche reprise d'une autre soirée. */
export function VieilleAffiche() {
	const { affiche } = useDoutes()
	return affiche ? (
		<p className="lt-alerte" role="status">
			C’est l’affiche du <b>{affiche}</b>. Si la date est écrite dessus, changez-la : la croix, puis la nouvelle image.
		</p>
	) : null
}
