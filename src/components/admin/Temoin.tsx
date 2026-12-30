'use client'
import { useAllFormFields, useDocumentInfo, useEditDepth, useForm, useFormModified, useModal } from '@payloadcms/ui'
import { reduceFieldsToValues } from 'payload/shared'
import { useEffect } from 'react'
import { useFrappe } from './frappe'
import { A_RELIRE, suivi } from './sauvegarde'

const PERIMEE = 'document-stale-data'

/** Sur chaque fiche : ce qu'elle contient en ce moment, à comparer avec ce qui est parti (voir sauvegarde.tsx). */
export function Temoin() {
	const [champs] = useAllFormFields()
	const modifiee = useFormModified()
	const { setModified } = useForm()
	const { collectionSlug, globalSlug, id, setUnpublishedVersionCount } = useDocumentInfo()
	// la fiche d'une image s'ouvre par-dessus celle qu'on écrit : on suit celle du dessous
	const dessus = useEditDepth() > 1
	useFrappe(!dessus)
	useEffect(() => {
		if (dessus) return
		const { updatedAt: _, vu: __, ...contenu } = reduceFieldsToValues(champs)
		suivi.fiche = JSON.stringify(contenu)
		// Payload la dit « pas modifiée » même quand l'enregistrement a échoué
		if (modifiee) return
		if (!suivi.echec) suivi.garde = suivi.fiche
		// refusée : « Mettre en ligne » reste allumé, pour réessayer sans rien retaper
		else if (!document.querySelector('.autosave')) setModified(true)
	}, [champs, dessus, modifiee, setModified])
	useEffect(() => {
		if (!dessus) return
		suivi.fenetre = Boolean(modifiee)
		return () => {
			suivi.fenetre = false
		}
	}, [dessus, modifiee])
	useEffect(() => {
		if (dessus) return
		// gardé en brouillon sans passer par Payload : on lui dit qu'il reste quelque chose à mettre en ligne
		const rallumer = () => setUnpublishedVersionCount(n => n + 1)
		window.addEventListener(A_RELIRE, rallumer)
		return () => window.removeEventListener(A_RELIRE, rallumer)
	}, [dessus, setUnpublishedVersionCount])
	useEffect(() => {
		if (!dessus)
			suivi.adresse = `/api/${globalSlug ? `globals/${globalSlug}` : [collectionSlug, id].filter(Boolean).join('/')}`
	}, [collectionSlug, dessus, globalSlug, id])
	useEffect(() => {
		if (dessus) return
		suivi.ecran = crypto.randomUUID()
		return () => {
			suivi.adresse = suivi.ecran = suivi.fiche = suivi.garde = ''
			suivi.echec = false
			suivi.ratee = null
			suivi.recu = { quand: 0, quoi: [] }
		}
	}, [dessus])

	// « Rechargez, ce que vous avez écrit sera perdu » : non, le serveur réunit les deux (src/payload/ensemble.ts)
	const { closeModal, isModalOpen } = useModal()
	const perimee = isModalOpen(PERIMEE)
	useEffect(() => {
		if (perimee) closeModal(PERIMEE)
	}, [closeModal, perimee])
	return null
}
