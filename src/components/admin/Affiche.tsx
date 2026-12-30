'use client'
import { useField, useFormFields } from '@payloadcms/ui'
import { useRef, useState } from 'react'
import { IMAGES } from '@/payload/rayons'
import { envoyerImage, messageDe } from './appeler'

/** Une soirée, c'est d'abord une affiche : on la prend dans son téléphone, sans passer par la réserve ni la décrire. */
export function AfficheDirecte() {
	const { setValue, value } = useField<number | null>({ path: 'affiche' })
	const titre = useFormFields(([champs]) =>
		String(champs.titre?.value ?? '')
			.replaceAll('*', '')
			.trim()
	)
	const [envoi, setEnvoi] = useState(false)
	const [erreur, setErreur] = useState('')
	const choix = useRef<HTMLInputElement>(null)
	return (
		<div className="lt-affiche">
			<input
				ref={choix}
				type="file"
				accept={IMAGES.join()}
				aria-label="Choisir l’affiche sur cet appareil"
				hidden
				onChange={async e => {
					const fichier = e.target.files?.[0]
					e.target.value = ''
					if (!fichier) return
					setEnvoi(true)
					setErreur('')
					try {
						setValue(await envoyerImage(fichier, titre ? `Affiche : ${titre}` : 'Affiche d’une soirée à la taverne'))
					} catch (x) {
						setErreur(messageDe(x))
					}
					setEnvoi(false)
				}}
			/>
			<button
				type="button"
				className={`lt-bouton${value ? ' lt-bouton--petit' : ' lt-bouton--plein'}`}
				disabled={envoi}
				onClick={() => choix.current?.click()}
			>
				{envoi ? 'Un instant…' : value ? 'Prendre une autre affiche' : 'Choisir l’affiche sur cet appareil'}
			</button>
			{erreur ? (
				<p className="lt-erreur" role="alert">
					{erreur}
				</p>
			) : null}
		</div>
	)
}
