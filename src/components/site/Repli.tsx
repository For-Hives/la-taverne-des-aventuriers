'use client'

import { useEffect, useId, useRef, useState } from 'react'

/** Une description longue : entière sur un écran large, deux lignes et « Lire la suite » sur un téléphone. */
export default function Repli({ de, texte }: { de: string; texte: string }) {
	const ref = useRef<HTMLParagraphElement>(null)
	const id = useId()
	const [coupe, setCoupe] = useState(false)
	const [ouvert, setOuvert] = useState(false)
	useEffect(() => {
		const p = ref.current
		if (!p) return
		// replié, le texte dépasse sa boîte ; sur un écran large il n'est jamais coupé et le bouton n'existe pas
		const mesure = new ResizeObserver(() => {
			if (p.dataset.ouvert === undefined) setCoupe(p.scrollHeight > p.clientHeight + 2)
		})
		mesure.observe(p)
		return () => mesure.disconnect()
	}, [])
	return (
		<div className="produit-repli" data-coupe={(coupe && !ouvert) || undefined}>
			<p ref={ref} id={id} className="produit-texte" data-ouvert={ouvert || undefined}>
				{texte}
			</p>
			{coupe && (
				<button
					type="button"
					className="produit-suite"
					aria-expanded={ouvert}
					aria-controls={id}
					onClick={() => setOuvert(!ouvert)}
				>
					{ouvert ? 'Replier' : 'Lire la suite'}
					<span className="muet"> : {de}</span>
				</button>
			)}
		</div>
	)
}
