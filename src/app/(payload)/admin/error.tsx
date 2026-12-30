'use client'

/** La base ne répond pas : l'admin le dit dans nos mots, et propose de recommencer. */
export default function PanneAdmin({ retry }: { error: unknown; retry: () => void }) {
	return (
		<div className="lt-accueil gutter--left gutter--right">
			<h1>L’admin ne répond pas</h1>
			<p>Le site, lui, n’a rien perdu. Attendez une minute, puis réessayez. Si ça dure, écrivez à Andy.</p>
			<p>
				<button type="button" className="lt-bouton lt-bouton--plein" onClick={() => retry()}>
					Réessayer
				</button>
			</p>
		</div>
	)
}
