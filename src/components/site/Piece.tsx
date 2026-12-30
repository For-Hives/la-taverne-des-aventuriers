'use client'

import { type CSSProperties, type ReactNode, useLayoutEffect, useRef } from 'react'
import { calque } from '@/experience/calque'
import { FIN, plan } from './plan'

/** Qui défile à toute vitesse ne regarde pas les murs se tracer : la salle est bâtie d'emblée. En pixels par ms. */
const VITE = 4
const allure = { quand: 0, vitesse: 0, y: 0 }
if (typeof window !== 'undefined')
	window.addEventListener(
		'scroll',
		() => {
			const duree = performance.now() - allure.quand
			allure.vitesse = duree > 200 ? 0 : Math.abs(scrollY - allure.y) / Math.max(duree, 8)
			allure.quand = performance.now()
			allure.y = scrollY
		},
		{ passive: true }
	)
const presse = () => performance.now() - allure.quand < 200 && allure.vitesse > VITE

type Props = {
	angles?: 'carres' | 'ronds'
	/** ce que la grille devient sur grand écran : « 5fr 7fr » ; une seule colonne au-dessous de 900 px */
	colonnes?: string
	className?: string
	entree?: 'est' | 'nord'
	/** son contenu se lit sans attendre le tracé : l'image principale de la page y est */
	prete?: boolean
	/** où se trouve la porte sur le mur du nord, de 0 à 1 */
	porte?: number
	/** les cellules de la pièce, dans l'ordre de lecture */
	children: ReactNode
}

/**
 * Une pièce du plan : ses murs se tracent autour du texte quand elle arrive à l'écran, une seule fois. Sans JavaScript,
 * c'est une feuille de papier ordinaire ; avec « mouvement réduit », la pièce est déjà bâtie.
 */
export default function Piece({
	angles = 'carres',
	children,
	className = '',
	colonnes,
	entree = 'nord',
	porte,
	prete,
}: Props) {
	const ref = useRef<HTMLDivElement>(null)

	// avant la première image : une pièce déjà lisible ne perd pas son papier le temps que la toile arrive
	useLayoutEffect(() => {
		const hote = ref.current
		if (!hote) return
		const calme = window.matchMedia('(prefers-reduced-motion: reduce)').matches
		const cellules = [...hote.children].filter(
			(e): e is HTMLElement => e instanceof HTMLElement && e.tagName !== 'CANVAS'
		)
		const debuts = cellules.map(() => Number.POSITIVE_INFINITY)
		const minuteries: number[] = []
		let image = 0
		for (const c of cellules) c.dataset.etat = 'attente'
		hote.dataset.batie = ''
		const murs = plan(hote, cellules)
		// la taille de ses murs : une image arrivée juste après agrandit la salle, et ils doivent la suivre
		const relever = () => cellules.map(c => `${c.offsetWidth}x${c.offsetHeight}`).join()
		let taille = relever()
		calque.ouvrir()

		const ages = () => debuts.map(d => (performance.now() - d) / 1000)
		const boucle = () => {
			const a = ages()
			murs.dessiner(a)
			image = a.some(v => v > Number.NEGATIVE_INFINITY && v < FIN) ? requestAnimationFrame(boucle) : 0
		}
		const poser = (c: HTMLElement) => {
			if (c.dataset.etat === 'pose') return
			c.dataset.etat = 'pose'
			debuts[cellules.indexOf(c)] = performance.now() - 6e4
			if (!image) murs.dessiner(ages())
		}
		const entrer = (c: HTMLElement, rang: number) => {
			if (c.dataset.etat !== 'attente') return
			const retard = rang * 0.1
			c.style.setProperty('--retard', `${retard}s`)
			c.dataset.etat = 'entre'
			debuts[cellules.indexOf(c)] = performance.now() + retard * 1000
			minuteries.push(window.setTimeout(() => poser(c), (retard + FIN) * 1000))
			if (!image) image = requestAnimationFrame(boucle)
		}
		const guetter = (rootMargin: string, suite?: () => void) => {
			const observer = new IntersectionObserver(
				entrees => {
					const arrives = entrees.filter(e => e.isIntersecting)
					for (const e of entrees) {
						const c = e.target as HTMLElement
						if (e.isIntersecting && !calme && !presse()) entrer(c, arrives.indexOf(e))
						else if (e.isIntersecting || e.boundingClientRect.bottom < 0) poser(c)
						else continue
						observer.unobserve(c)
						suite?.()
						suite = undefined
					}
				},
				{ rootMargin }
			)
			for (const c of cellules) if (c.dataset.etat === 'attente') observer.observe(c)
			return observer
		}
		// La première salle lance le tracé ; dès lors les suivantes prennent de l'avance, et aucun mur ne s'arrête dans le vide.
		// Un sol déjà posé n'attend pas ses murs : ils partent juste avant qu'il n'entre à l'écran.
		const seuil = prete ? '0px 0px 12% 0px' : '0px 0px -4% 0px'
		const observateurs = [guetter(seuil, () => observateurs.push(guetter('0px 0px 70% 0px')))]
		// Au clavier, la cellule visée est là tout de suite.
		const atteindre = (e: FocusEvent) => {
			for (const c of cellules) if (c.contains(e.target as Node)) poser(c)
		}
		hote.addEventListener('focusin', atteindre)
		const mesure = new ResizeObserver(() => {
			if (taille === relever()) return
			taille = relever()
			murs.mesurer()
		})
		for (const c of cellules) mesure.observe(c)

		return () => {
			for (const o of observateurs) o.disconnect()
			mesure.disconnect()
			cancelAnimationFrame(image)
			for (const m of minuteries) window.clearTimeout(m)
			hote.removeEventListener('focusin', atteindre)
			murs.fermer()
			delete hote.dataset.batie
			for (const c of cellules) delete c.dataset.etat
		}
	}, [prete])

	return (
		<div
			ref={ref}
			className={`piece ${className}`}
			data-angles={angles}
			data-colonnes={colonnes ? '' : undefined}
			data-entree={entree}
			data-porte={porte}
			data-prete={prete || undefined}
			style={colonnes ? ({ '--colonnes': colonnes } as CSSProperties) : undefined}
		>
			{children}
		</div>
	)
}
