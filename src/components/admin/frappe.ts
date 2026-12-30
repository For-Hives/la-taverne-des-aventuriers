'use client'
import { useAllFormFields, useForm } from '@payloadcms/ui'
import { useLayoutEffect, useRef } from 'react'
import { pareil } from '@/payload/fusion'
import { suivi } from './sauvegarde'

/** Un champ, par son chemin : « bouton.texte », « lignes.0.nom ». */
const lire = (contenu: unknown, chemin: string) =>
	chemin.split('.').reduce<unknown>((o, cle) => (o as Record<string, unknown> | null)?.[cle], contenu)

/**
 * Pendant qu'une sauvegarde est en route, Payload ne protège que le dernier champ touché : sur une connexion lente, le jour
 * et l'heure remplis juste avant reprenaient leur ancienne valeur quand la réponse arrivait. On retient donc tout ce qui a
 * changé depuis le dernier envoi, et on le remet.
 */
export function useFrappe(actif: boolean) {
	const [champs, dispatch] = useAllFormFields()
	const { setModified } = useForm()
	const tapes = useRef(new Map<string, unknown>())
	const avant = useRef(champs)

	useLayoutEffect(() => {
		if (!actif) return
		suivi.part = envoye => {
			for (const [chemin, v] of tapes.current)
				if (!envoye || pareil(lire(envoye, chemin), v)) tapes.current.delete(chemin)
		}
		return () => {
			suivi.part = null
		}
	}, [actif])

	useLayoutEffect(() => {
		const precedents = avant.current
		avant.current = champs
		if (!actif) return
		for (const [chemin, champ] of Object.entries(champs))
			if (champ.isModified && !champ.rows && champ.value !== precedents[chemin]?.value)
				tapes.current.set(chemin, champ.value)
		// la copie de travail (`vu`) ne change qu'avec une réponse du serveur
		const reponse = champs.vu?.value !== precedents.vu?.value
		let remis = false
		for (const [chemin, v] of tapes.current) {
			if (chemin in champs && pareil(champs[chemin].value, v)) continue
			// une ligne déplacée ou enlevée : ce n'est plus le même champ
			if (!reponse || !(chemin in champs)) tapes.current.delete(chemin)
			else {
				dispatch({ path: chemin, type: 'UPDATE', value: v })
				remis = true
			}
		}
		if (remis) setModified(true)
	}, [actif, champs, dispatch, setModified])
}
