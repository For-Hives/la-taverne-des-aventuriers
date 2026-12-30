'use client'

import Image from 'next/image'
import { useState } from 'react'

/** Une vidéo YouTube : rien n'est chargé chez YouTube avant le clic. */
export default function Video({ id }: { id: string }) {
	const [joue, setJoue] = useState(false)
	return (
		<div className="video">
			{joue ? (
				<iframe
					src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`}
					title="Vidéo de La Taverne des Aventuriers"
					allow="autoplay; encrypted-media; picture-in-picture"
					allowFullScreen
				/>
			) : (
				<button type="button" onClick={() => setJoue(true)}>
					<Image
						src={`https://i.ytimg.com/vi/${id}/hqdefault.jpg`}
						alt=""
						width={480}
						height={360}
						sizes="42rem"
						onError={e => e.currentTarget.remove()}
					/>
					<svg viewBox="0 0 64 64" width="64" height="64" aria-hidden="true">
						<path d="M32 4.5c16-.4 27.6 11.6 27.4 27.7C59.2 48 47.8 59.7 32 59.5 16 59.3 4.5 47.7 4.6 31.8 4.7 16.2 16.3 4.9 32 4.5Z" />
						<path d="M25.5 20.3 45 32.2 25.7 43.9Z" className="plein" />
					</svg>
					<span>Voir la vidéo</span>
					<small>Elle se lit depuis YouTube.</small>
				</button>
			)}
		</div>
	)
}
