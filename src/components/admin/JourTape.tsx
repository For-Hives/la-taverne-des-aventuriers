'use client'
import { useField } from '@payloadcms/ui'
import { useEffect, useRef, useState } from 'react'
import { jourDe } from '@/lib/horaires'
import { lireJour } from '@/utils/jour'

/**
 * Ce qui vient d'être tapé, case par case. Lu à la frappe : en quittant la case, le calendrier a déjà effacé ce qu'il n'a pas
 * compris. Rangé hors du composant : Payload le recrée quand une sauvegarde revient, au milieu d'une frappe s'il le faut.
 */
const tapes = new WeakMap<HTMLElement, string>()

/**
 * Sous un jour. Le calendrier de Payload oubliait sans rien dire ce qu'il ne savait pas lire (« 16/1 », « 18 janvier ») et
 * remettait l'ancienne date : on lit nous-mêmes ce qui est tapé, et on le dit quand on n'a pas compris.
 */
export function JourTape({ path }: { path: string }) {
	const { setValue, value } = useField<string | null>({ path })
	const [perdu, setPerdu] = useState('')
	const ici = useRef<HTMLElement>(null)
	const valeur = useRef(value)
	valeur.current = value

	useEffect(() => {
		const champ = ici.current?.closest<HTMLElement>('.field-type')
		if (!champ) return
		let efface = ''
		const lire = (e: Event) => {
			const case_ = e.target
			if (!(case_ instanceof HTMLInputElement)) return
			if (e.type === 'beforeinput') {
				// vide sans qu'on l'ait vidée : revenu très vite dans la case, le calendrier a effacé les premiers caractères
				if (!case_.value) efface = tapes.get(champ) ?? ''
				return
			}
			if (e.type === 'input') {
				if (efface && case_.value)
					Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(case_, efface + case_.value)
				efface = ''
				tapes.set(champ, case_.value.trim())
				setPerdu('')
				return
			}
			if (e instanceof KeyboardEvent && e.key !== 'Enter') return
			const tape = tapes.get(champ)
			tapes.delete(champ)
			if (!tape) return
			const jour = lireJour(tape, jourDe(new Date()))
			if (!jour) setPerdu(tape)
			else if (!valeur.current || jourDe(valeur.current) !== jour) setValue(`${jour}T12:00:00.000Z`)
		}
		const quand = ['beforeinput', 'input', 'focusout', 'keydown']
		for (const q of quand) champ.addEventListener(q, lire, true)
		return () => {
			for (const q of quand) champ.removeEventListener(q, lire, true)
		}
	}, [setValue])
	// un jour choisi, le reproche n’a plus lieu d’être
	useEffect(() => setPerdu(''), [value])

	return (
		<small ref={ici} className="lt-erreur" role="status">
			{perdu ? `« ${perdu} » : je n’ai pas compris ce jour. Écrivez-le comme 22/01/2027.` : ''}
		</small>
	)
}
