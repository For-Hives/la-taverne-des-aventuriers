'use client'

import { useEffect, useRef, useState } from 'react'

/** Le plan de la taverne, réduit : une case par salle, qui suit la lecture et mène à chacune. */
export default function MiniPlan({ salles }: { salles: { id: string; nom: string }[] }) {
	const [ici, setIci] = useState('')
	/** collé sous la barre du haut, le plan devient une bande pleine : rien ne se lit au travers */
	const [colle, setColle] = useState(false)
	/** la dernière case est à l'écran : plus rien à deviner sur la droite */
	const [fin, setFin] = useState(false)
	const plan = useRef<HTMLElement>(null)

	useEffect(() => {
		const sections = salles.map(s => document.getElementById(s.id)).filter(e => e !== null)
		const suivre = () => {
			const bas = plan.current?.getBoundingClientRect()
			const colleA = plan.current ? Number.parseFloat(getComputedStyle(plan.current).top) : 0
			setColle((bas?.top ?? 999) < colleA + 2)
			// une salle atteinte par son lien est la bonne, même sur un écran bas
			const seuil = Math.max(window.innerHeight * 0.4, (bas?.bottom ?? 0) + 130)
			setIci(sections.findLast(s => s.getBoundingClientRect().top < seuil)?.id ?? '')
		}
		suivre()
		window.addEventListener('scroll', suivre, { passive: true })
		return () => window.removeEventListener('scroll', suivre)
	}, [salles])

	// Sur un téléphone, le plan glisse pour garder la salle en vue.
	useEffect(() => {
		const liste = plan.current?.firstElementChild
		const lien = plan.current?.querySelector<HTMLElement>('[aria-current]')
		if (liste && lien)
			liste.scrollTo({ behavior: 'smooth', left: lien.offsetLeft - (liste.clientWidth - lien.offsetWidth) / 2 })
	}, [ici])

	return (
		<nav
			ref={plan}
			className="mini-plan"
			data-colle={colle || undefined}
			data-fin={fin || undefined}
			aria-label="Les salles de la carte"
		>
			<ul onScroll={({ currentTarget: l }) => setFin(l.scrollLeft + l.clientWidth > l.scrollWidth - 12)}>
				{salles.map(s => (
					<li key={s.id}>
						<a href={`#${s.id}`} aria-current={ici === s.id ? 'location' : undefined}>
							{s.nom}
						</a>
					</li>
				))}
			</ul>
		</nav>
	)
}
