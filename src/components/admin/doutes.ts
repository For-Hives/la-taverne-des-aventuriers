'use client'
import { useDocumentInfo, useFormFields } from '@payloadcms/ui'
import { useEffect, useState } from 'react'
import { type Horaires, horsHoraires, jourDe } from '@/lib/horaires'
import { enDesaccord } from '@/lib/redater'
import { texteDe } from '@/lib/texte'
import { lireHeure } from '@/utils/heure'

export const enJour = (iso: string) =>
	new Date(iso).toLocaleDateString('fr-FR', {
		day: 'numeric',
		month: 'long',
		timeZone: 'Europe/Paris',
		year: 'numeric',
	})

/** Ce qui cloche peut-être sur la fiche d'une soirée : on le dit à côté du champ, et une fois encore avant de publier. */
export function useDoutes() {
	const { hasPublishedDoc, id } = useDocumentInfo()
	const [affiche, date, autreDate, heure, description, resume, genre, titre] = useFormFields(([champs]) => [
		champs.affiche?.value,
		champs.date?.value,
		champs.autreDate?.value,
		champs.heure?.value,
		champs.description?.value,
		champs.resume?.value,
		champs.genre?.value,
		champs.titre?.value,
	])
	const jour = date ? String(date) : null
	const second = autreDate ? String(autreDate) : null

	// Une affiche porte presque toujours sa date. Si une autre soirée la montre déjà, c'est sans doute l'ancienne.
	const image = affiche && typeof affiche === 'object' && 'id' in affiche ? affiche.id : affiche
	const [autres, setAutres] = useState<{ dates: string[]; image: unknown }>()
	useEffect(() => {
		if (!image || hasPublishedDoc) return
		const arret = new AbortController()
		const question = new URLSearchParams({
			depth: '0',
			limit: '20',
			'select[date]': 'true',
			// la première soirée qui l'a montrée : c'est pour elle qu'on l'a dessinée
			sort: 'date',
			'where[affiche][equals]': String(image),
			...(id ? { 'where[id][not_equals]': String(id) } : {}),
		})
		fetch(`/api/evenements?${question}`, { signal: arret.signal })
			.then(r => r.json())
			.then(({ docs = [] }: { docs?: { date?: string }[] }) =>
				setAutres({ dates: docs.flatMap(d => d.date ?? []), image })
			)
			.catch(() => {})
		return () => arret.abort()
	}, [hasPublishedDoc, id, image])
	const vieille =
		!hasPublishedDoc && autres?.image === image && jour
			? autres?.dates.find(d => jourDe(d) !== jourDe(jour))
			: undefined

	// ce que disent les horaires de ce jour-là, congés compris
	const [horaires, setHoraires] = useState<Horaires>()
	useEffect(() => {
		const arret = new AbortController()
		fetch('/api/globals/pratique?depth=0', { signal: arret.signal })
			.then(r => (r.ok ? r.json() : undefined))
			.then(setHoraires)
			.catch(() => {})
		return () => arret.abort()
	}, [])
	const jours = [jour, second].flatMap(j => (j && jourDe(j) >= jourDe(new Date()) ? jourDe(j) : []))
	const ferme =
		horaires && genre !== 'programme'
			? [...new Set(jours.flatMap(j => horsHoraires(j, lireHeure(heure), horaires) ?? []))]
			: []

	const racine = (description as { root?: Parameters<typeof texteDe>[0] } | null)?.root
	return {
		/** ça ne partira pas en ligne : pas de jour, pas de nom, ou une heure qui n'existe pas */
		bloque: !jour || !String(titre ?? '').trim() || Boolean(heure && !/^\d\d:\d\d$/.test(lireHeure(heure) ?? '')),
		/** la taverne n'est pas ouverte à ce moment-là */
		ferme,
		/** ce que les clients chercheront sans le trouver */
		manque: hasPublishedDoc
			? []
			: [!heure && genre !== 'programme' && 'Vous n’avez pas mis d’heure.', !image && 'Elle n’a pas d’affiche.'].filter(
					m => typeof m === 'string'
				),
		/** la date de la soirée d'où vient l'affiche */
		affiche: vieille ? enJour(vieille) : null,
		/** la date de la fiche, quand elle est derrière nous et que la soirée n'a jamais été en ligne */
		passee: !hasPublishedDoc && jour && jourDe(second ?? jour) < jourDe(new Date()) ? enJour(second ?? jour) : null,
		/** les dates et les heures du texte qui ne sont pas celles de la fiche */
		texte: enDesaccord(`${String(resume ?? '')} ${racine ? texteDe(racine) : ''}`, {
			autreDate: second,
			date: jour,
			heure: lireHeure(heure),
			mois: genre === 'programme',
		}).slice(0, 3),
	}
}
