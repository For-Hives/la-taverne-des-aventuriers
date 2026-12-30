'use client'
import { SaveButton, useAuth, useDocumentInfo } from '@payloadcms/ui'
import { useEffect, useState } from 'react'

/** Une image rejoint la réserve, une personne reçoit un accès : ni l'une ni l'autre ne se « met en ligne ». */
export const GarderImage = () => <SaveButton label="Garder cette image" />
/** Un prix, un duel, les horaires : pas de brouillon, les clients le voient aussitôt. */
export const MettreEnLigne = () => <SaveButton label="Mettre en ligne" />
export const DonnerAcces = () => {
	const { id } = useDocumentInfo()
	return <SaveButton label={id ? 'Enregistrer' : 'Donner l’accès'} />
}

/** Deux cases de points se remplissent à l'aveugle : on peut les lire avant de donner l'accès. */
export function MontrerMotDePasse() {
	const [montre, setMontre] = useState(false)
	useEffect(() => {
		const type = montre ? 'text' : 'password'
		const poser = () => {
			for (const champ of document.querySelectorAll<HTMLInputElement>('#field-password, #field-confirm-password'))
				if (champ.type !== type) champ.type = type
		}
		poser()
		if (!montre) return
		// React remet « password » chaque fois qu'on y écrit
		const veille = new MutationObserver(poser)
		veille.observe(document.body, { attributeFilter: ['type'], childList: true, subtree: true })
		return () => veille.disconnect()
	}, [montre])
	return (
		<label className="lt-coche lt-montrer">
			<input type="checkbox" checked={montre} onChange={e => setMontre(e.target.checked)} />
			Montrer le mot de passe
		</label>
	)
}

const Sortie = () => (
	<a className="lt-sortie" href="/admin/logout">
		Se déconnecter
	</a>
)
/** En bas du menu, en toutes lettres. */
export const Deconnexion = Sortie
/** Et sur sa propre fiche. */
export function DeconnexionDuCompte() {
	const { user } = useAuth()
	const { id } = useDocumentInfo()
	return user && user.id === id ? <Sortie /> : null
}

export const MotDePasseOublie = () => (
	<p className="lt-oublie">
		Mot de passe oublié ? Une autre personne de l’équipe peut vous en donner un nouveau, dans « Qui peut modifier ».
		Personne d’autre ? Écrivez à Andy, qui a fait le site : <a href="https://andy-cinquin.com">andy-cinquin.com</a>
	</p>
)
