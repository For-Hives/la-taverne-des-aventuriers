'use client'
import {
	ConfirmationModal,
	PublishButton,
	SaveButton,
	useDocumentInfo,
	useDocumentTitle,
	useForm,
	useFormFields,
	useModal,
} from '@payloadcms/ui'
import { type ReactNode, useRef, useState } from 'react'
import { direPrix, etonnant } from '@/lib/produits'
import { messageDe } from './appeler'
import { useDoutes } from './doutes'
import { annoncer } from './nouvelle'
import { Refaire } from './Refaire'
import { useTitreParDefaut } from './Titre'

const NOUVELLE = 'Nouvelle soirée'

/** Sur la fiche d'une soirée, à côté de « Mettre en ligne ». */
export function AideEvenement() {
	const { hasPublishedDoc, id, isTrashed } = useDocumentInfo()
	const { title } = useDocumentTitle()
	const sansNom = useTitreParDefaut(NOUVELLE)
	return id && !isTrashed && !sansNom && title !== NOUVELLE ? (
		<>
			{hasPublishedDoc ? <Retirer id={id} /> : null}
			<Refaire id={Number(id)} mot="Refaire à une autre date" />
		</>
	) : null
}

/** Payload range ce geste dans le menu « ⋮ », juste sous « Supprimer ». */
function Retirer({ id }: { id: number | string }) {
	const { openModal } = useModal()
	const { setModified } = useForm()
	const [erreur, setErreur] = useState('')
	const boite = `retirer-${id}`
	return (
		<>
			<button type="button" className="lt-bouton lt-bouton--petit" onClick={() => openModal(boite)}>
				Retirer du site
			</button>
			{erreur ? <p className="lt-erreur">{erreur}</p> : null}
			<ConfirmationModal
				body="Les clients ne la verront plus. La fiche reste ici : vous pourrez la remettre en ligne quand vous voudrez."
				confirmLabel="Oui, la retirer"
				heading="Retirer cette soirée du site ?"
				modalSlug={boite}
				onConfirm={async () => {
					try {
						const reponse = await fetch(`/api/evenements/${id}?depth=0`, {
							body: JSON.stringify({ _status: 'draft' }),
							headers: { 'Content-Type': 'application/json' },
							method: 'PATCH',
						})
						if (!reponse.ok) throw new Error('Ça n’a pas marché. Réessayez dans un instant.')
						setModified(false)
						annoncer('Elle n’est plus sur le site. Sa fiche reste ici.')
						window.location.reload()
					} catch (e) {
						setErreur(messageDe(e))
					}
				}}
			/>
		</>
	)
}

/** « Mettre en ligne », qui relit la fiche avec vous quand quelque chose a l'air d'une ancienne soirée. */
export function PublierSoiree() {
	const { hasPublishedDoc, id } = useDocumentInfo()
	const { affiche, bloque, ferme, manque, passee, texte } = useDoutes()
	const doutes = [
		passee && `Le ${passee} est déjà passé.`,
		// déjà en ligne, on l'a déjà demandé
		...(hasPublishedDoc ? [] : ferme),
		texte.length > 0 && `Le texte dit encore ${texte.join(', ')}.`,
		affiche && `L’affiche est celle du ${affiche}.`,
		...manque,
	].filter(d => typeof d === 'string')
	return (
		// un champ à corriger se dit d'abord : inutile de demander « quand même ? » pour refuser ensuite
		<Relu boite={`publier-${id ?? 'nouvelle'}`} doutes={bloque ? [] : doutes}>
			<PublishButton />
		</Relu>
	)
}

/** Une boisson : 4500 € au lieu de 4,50 €, ça se demande avant. */
export function PublierBoisson() {
	const { id } = useDocumentInfo()
	const doutes = useFormFields(([champs]) =>
		[champs.prix, champs.prixGrand]
			.flatMap(c => {
				const [n, avant] = [c?.value, c?.initialValue].map(v => (typeof v === 'number' ? v : null))
				if (n === null || n === avant || !etonnant(n, avant)) return []
				return `${n ? direPrix(n) : 'Gratuit'}${avant ? `, au lieu de ${direPrix(avant)}` : ''} ?`
			})
			.join('|')
	)
	return (
		<Relu boite={`publier-boisson-${id ?? 'nouvelle'}`} doutes={doutes ? doutes.split('|') : []}>
			<SaveButton label="Mettre en ligne" />
		</Relu>
	)
}

/** Un bouton qui demande d'abord, s'il y a un doute. */
function Relu({ boite, children, doutes }: { boite: string; children: ReactNode; doutes: string[] }) {
	const { openModal } = useModal()
	const bouton = useRef<HTMLDivElement>(null)
	const relu = useRef(false)
	return (
		<>
			<div
				className="lt-publier"
				ref={bouton}
				onClickCapture={e => {
					if (doutes.length && !relu.current) {
						e.preventDefault()
						e.stopPropagation()
						openModal(boite)
					}
					relu.current = false
				}}
			>
				{children}
			</div>
			<ConfirmationModal
				body={
					<ul className="lt-doutes">
						{doutes.map(d => (
							<li key={d}>{d}</li>
						))}
					</ul>
				}
				cancelLabel="Non, je corrige"
				confirmLabel="Oui, mettre en ligne"
				heading="Mettre en ligne quand même ?"
				modalSlug={boite}
				onConfirm={() => {
					relu.current = true
					bouton.current?.querySelector('button')?.click()
				}}
			/>
		</>
	)
}
