'use client'

import { RefreshRouteOnSave } from '@payloadcms/live-preview-react'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { MONTRER } from '@/lib/apercu'

/** Dans l'aperçu de l'admin : la page se met à jour à chaque mot tapé et vient à la partie qu'on ouvre. */
export default function Apercu() {
	const router = useRouter()
	const [origine, setOrigine] = useState('')
	useEffect(() => {
		setOrigine(window.location.origin)
		const venir = (e: MessageEvent) => {
			if (e.origin !== window.location.origin || e.data?.type !== MONTRER) return
			const partie = [...document.querySelectorAll<HTMLElement>('[data-partie]')].find(
				p => p.dataset.partie === e.data.partie
			)
			partie?.scrollIntoView({ behavior: 'smooth', block: 'start' })
		}
		window.addEventListener('message', venir)
		return () => window.removeEventListener('message', venir)
	}, [])
	return origine ? <RefreshRouteOnSave refresh={() => router.refresh()} serverURL={origine} /> : null
}
