'use client'
import { useDocumentInfo, useDocumentTitle } from '@payloadcms/ui'
import { useEffect } from 'react'

/**
 * Sans nom, une fiche afficherait son numéro ou « [Sans nom] » en grand. Payload l'écrit dans la même passe, juste après
 * nous : on attend qu'il ait fini, et on recommence à chaque fois qu'il le remet (« title »).
 */
export function useTitreParDefaut(mot: string): boolean {
	const { id } = useDocumentInfo()
	const { setDocumentTitle, title } = useDocumentTitle()
	const sansNom = !title || title === String(id) || title.startsWith('[')
	useEffect(() => {
		if (!sansNom) return
		const apres = setTimeout(() => setDocumentTitle(mot))
		return () => clearTimeout(apres)
	}, [mot, sansNom, setDocumentTitle, title])
	return sansNom
}

export function TitreParDefaut({ mot }: { mot: string }) {
	useTitreParDefaut(mot)
	return null
}
