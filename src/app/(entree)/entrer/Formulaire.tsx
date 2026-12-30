'use client'

import { useActionState, useState } from 'react'
import { entrer } from './actions'

export default function Formulaire({ suite }: { suite: string }) {
	const [erreur, action, attend] = useActionState(entrer, '')
	const [visible, setVisible] = useState(false)
	return (
		<form action={action}>
			<label htmlFor="mot-de-passe">Mot de passe</label>
			<div className="porte-champ">
				<input
					id="mot-de-passe"
					name="mot-de-passe"
					type={visible ? 'text' : 'password'}
					autoComplete="current-password"
					autoCapitalize="none"
					spellCheck={false}
					required
					aria-invalid={erreur ? true : undefined}
					aria-describedby={erreur ? 'erreur' : undefined}
				/>
				<button type="button" onClick={() => setVisible(!visible)}>
					{visible ? 'Cacher' : 'Montrer'}
				</button>
			</div>
			<input type="hidden" name="suite" value={suite} />
			<p id="erreur" className="porte-erreur" role="alert">
				{!attend && erreur}
			</p>
			<button type="submit" className="bouton bouton-plein" disabled={attend}>
				{attend ? 'On regarde…' : 'Pousser la porte'}
			</button>
		</form>
	)
}
