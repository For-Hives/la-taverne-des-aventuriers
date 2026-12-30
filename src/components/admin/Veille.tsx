'use client'
import { toast } from '@payloadcms/ui'
import { usePathname } from 'next/navigation'
import { type ReactNode, useEffect } from 'react'
import { lireNouvelle, NOUVELLE } from './nouvelle'
import { Depart, Relire, suivi, suivreLesDemandes } from './sauvegarde'

/**
 * « Mettre en ligne » s'éteint le temps d'une sauvegarde automatique, et un clic tombé là se perdait sans un mot. On le
 * retient, et on le refait dès que le bouton se rallume.
 */
function retenirLeClic() {
	let [frappe, parti, attente] = [0, false, 0]
	const bouton = () => document.querySelector<HTMLButtonElement>('#action-save')
	const surLui = (e: Event) => Boolean((e.target as HTMLElement).closest?.('#action-save'))
	const noter = (e: Event) => {
		if ((e.target as HTMLElement).closest?.('main form')) frappe = Date.now()
	}
	const cliquer = (e: MouseEvent) => {
		if (surLui(e)) parti = true
	}
	const appuyer = () => {
		parti = false
		clearInterval(attente)
	}
	const relacher = (e: PointerEvent) => {
		const enCours = suivi.enRoute > 0 || suivi.fiche !== suivi.garde || Date.now() - frappe < 5000
		// éteint parce qu'il n'y a rien à mettre en ligne : rien à refaire
		if (!surLui(e) || !enCours) return
		const fin = Date.now() + 15_000
		attente = window.setInterval(() => {
			if (parti || Date.now() > fin) clearInterval(attente)
			else if (bouton()?.disabled === false) {
				clearInterval(attente)
				bouton()?.click()
			}
		}, 120)
	}
	document.addEventListener('input', noter, true)
	document.addEventListener('click', cliquer, true)
	document.addEventListener('pointerdown', appuyer, true)
	document.addEventListener('pointerup', relacher, true)
	return () => {
		clearInterval(attente)
		document.removeEventListener('input', noter, true)
		document.removeEventListener('click', cliquer, true)
		document.removeEventListener('pointerdown', appuyer, true)
		document.removeEventListener('pointerup', relacher, true)
	}
}

/**
 * Payload compare les deux mots de passe dans le navigateur, mais il oublie de le faire si la fiche se met à jour au même
 * instant : un accès partait avec une faute de frappe que personne n'avait vue. On compare nous-mêmes, avant l'envoi.
 */
function comparerLesMotsDePasse() {
	const verifier = (e: Event) => {
		if (e.type === 'click' && !(e.target as HTMLElement).closest?.('#action-save')) return
		const [un, deux] = ['#field-password', '#field-confirm-password'].map(c =>
			document.querySelector<HTMLInputElement>(c)
		)
		if (!un || !deux || un.value === deux.value) return
		e.preventDefault()
		e.stopPropagation()
		toast.error('Les deux mots de passe sont différents.')
		deux.focus()
	}
	for (const quand of ['click', 'submit']) document.addEventListener(quand, verifier, true)
	return () => {
		for (const quand of ['click', 'submit']) document.removeEventListener(quand, verifier, true)
	}
}

/** Ce qui veille sur tout l'admin : les nouvelles à dire, la sauvegarde en cours, les cases à corriger. */
export function Veille({ children }: { children: ReactNode }) {
	const chemin = usePathname()
	useEffect(() => {
		// le cadre des messages se monte après nous
		const attente = setTimeout(() => {
			const nouvelle = lireNouvelle()
			if (nouvelle)
				toast.info(nouvelle.mot, { duration: nouvelle.reste ? Number.POSITIVE_INFINITY : 6000, id: NOUVELLE })
		}, 400)
		return () => {
			clearTimeout(attente)
			toast.dismiss(NOUVELLE)
		}
	}, [chemin])
	useEffect(retenirLeClic, [])
	useEffect(suivreLesDemandes, [])
	useEffect(montrerLesErreurs, [])
	useEffect(comparerLesMotsDePasse, [])
	return (
		<>
			{children}
			<Depart />
			<Relire />
		</>
	)
}

/** Quand un message dit qu'une case est à corriger, on ouvre sa partie, on y descend et on y place le curseur. */
function montrerLesErreurs() {
	const montrer = () => {
		const case_ = document.querySelector<HTMLElement>(
			'main form .field-type.error, main form .field-type:has(> .error)'
		)
		if (!case_) return
		for (
			let b = case_.closest('.collapsible--collapsed');
			b;
			b = b.parentElement?.closest('.collapsible--collapsed') ?? null
		)
			b.querySelector<HTMLElement>('.collapsible__toggle')?.click()
		setTimeout(() => {
			case_.scrollIntoView({ block: 'center' })
			case_.querySelector<HTMLElement>('input, textarea, [contenteditable="true"]')?.focus({ preventScroll: true })
		}, 350)
	}
	// le même message passe de « un instant » à « erreur » : c'est sa classe qui change, pas l'élément
	const vus = new WeakSet<Element>()
	const veille = new MutationObserver(() => {
		// « Supprimer ? » s'ouvre sur « Non, revenir », pas sur la case qui efface pour toujours
		const pourToujours = document.querySelector('#delete-forever')
		if (pourToujours && !vus.has(pourToujours)) {
			vus.add(pourToujours)
			setTimeout(
				() =>
					pourToujours.closest('dialog, .confirmation-modal')?.querySelector<HTMLElement>('#confirm-cancel')?.focus(),
				50
			)
		}
		for (const message of document.querySelectorAll('.toast-error'))
			if (!vus.has(message)) {
				vus.add(message)
				setTimeout(montrer, 100)
			}
	})
	veille.observe(document.body, { attributeFilter: ['class'], childList: true, subtree: true })
	return () => veille.disconnect()
}
