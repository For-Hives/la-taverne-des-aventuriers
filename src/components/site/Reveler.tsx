'use client'

import { type ReactNode, useEffect, useRef, useState } from 'react'

/** Fait apparaître son contenu en fondu, une seule fois, à son entrée dans l'écran (styles : .encre). */
export default function Reveler({ children, className = '' }: { children: ReactNode; className?: string }) {
	const ref = useRef<HTMLDivElement>(null)
	const [vu, setVu] = useState(false)
	useEffect(() => {
		if (!ref.current) return
		const observer = new IntersectionObserver(
			([entree]) => {
				if (!entree.isIntersecting) return
				setVu(true)
				observer.disconnect()
			},
			{ rootMargin: '0px 0px -12% 0px', threshold: 0.05 }
		)
		observer.observe(ref.current)
		return () => observer.disconnect()
	}, [])
	return (
		<div ref={ref} className={`encre ${className}`} data-vu={vu || undefined}>
			{children}
		</div>
	)
}
