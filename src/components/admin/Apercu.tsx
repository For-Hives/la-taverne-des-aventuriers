'use client'
import { useDocumentInfo, useLivePreviewContext } from '@payloadcms/ui'
import { useEffect, useState } from 'react'

/** Sur un téléphone, la page ne tient pas à côté des champs : un bouton la montre en plein écran, puis la referme. */
export function VoirApercu() {
	const { isLivePreviewEnabled, isLivePreviewing, setIsLivePreviewing } = useLivePreviewContext()
	const { isTrashed } = useDocumentInfo()
	const [ouvert, setOuvert] = useState(false)

	useEffect(() => {
		document.documentElement.classList.toggle('lt-apercu-ouvert', ouvert)
		return () => document.documentElement.classList.remove('lt-apercu-ouvert')
	}, [ouvert])

	// Un lien de l'accueil peut viser un champ (« #field-image ») : on ouvre sa partie, et on y descend. Les champs
	// arrivent après la page, donc on les attend un peu.
	useEffect(() => {
		const vise = window.location.hash.slice(1)
		if (!vise.startsWith('field-')) return
		let essais = 0
		const attente = setInterval(() => {
			const champ = document.getElementById(vise)
			if (!champ && ++essais < 25) return
			clearInterval(attente)
			champ?.closest('.collapsible--collapsed')?.querySelector<HTMLElement>('.collapsible__toggle')?.click()
			setTimeout(() => champ?.scrollIntoView({ block: 'center' }), 350)
		}, 200)
		return () => clearInterval(attente)
	}, [])

	return isLivePreviewEnabled && !isTrashed ? (
		<button
			type="button"
			className="lt-voir-apercu"
			aria-expanded={ouvert}
			onClick={() => {
				if (!isLivePreviewing) setIsLivePreviewing(true)
				setOuvert(!ouvert)
			}}
		>
			{ouvert ? 'Revenir aux champs' : 'Voir l’aperçu'}
		</button>
	) : null
}
/** Une page du site ne se retire pas : le geste de Payload disparaît du menu « ⋮ ». */
export const Rien = () => null
