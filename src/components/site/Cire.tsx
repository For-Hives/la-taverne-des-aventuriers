'use client'

import { type ReactNode, useEffect, useRef } from 'react'
import { auProcesseur } from '@/experience/processeur'

/** La coulée se regarde une fois par visite : au retour sur l'accueil, la cire est déjà froide. */
let vue = false

/**
 * Coule son titre à la cire. Le titre reste un vrai titre : d'abord tracé pâle sur la carte, puis couvert par la cire. Sans
 * JavaScript, sans WebGL ou si quelque chose échoue, il s'affiche à l'encre, comme les autres.
 */
export default function Cire({ children }: { children: ReactNode }) {
	const ref = useRef<HTMLDivElement>(null)
	useEffect(() => {
		const hote = ref.current
		const titre = hote?.querySelector('h1')
		if (!hote || !titre) return
		let defaire = () => {}
		let parti = false
		Promise.all([import('@/experience/cire'), document.fonts.ready])
			.then(([{ couler }]) => {
				if (parti) return
				const calme = window.matchMedia('(prefers-reduced-motion: reduce)').matches
				// arrivé trop tard : le titre est déjà à l'encre, on ne l'efface pas pour le réécrire
				const lisible = getComputedStyle(titre).color === 'rgb(88, 38, 21)'
				const coulee = !vue && !lisible && window.scrollY < window.innerHeight
				vue = true
				defaire = couler(hote, titre, { auProcesseur, calme, coulee })
			})
			.catch(() => {
				hote.dataset.cire = 'encre'
			})
		return () => {
			parti = true
			defaire()
			delete hote.dataset.cire
		}
	}, [])
	return (
		<div ref={ref} className="cire">
			{children}
		</div>
	)
}
