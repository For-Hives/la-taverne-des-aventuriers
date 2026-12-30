'use client'

import Image from 'next/image'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { type ReactNode, useEffect, useRef, useState } from 'react'
import { Lien } from './Bouton'
import Icone from './Icone'
import Piece from './Piece'
import Titre from './Titre'

export type Entree = { id?: string | null; lien?: string | null; texte: string }

/** Ce qu'on trouve dans chaque salle du menu. Une page ajoutée par l'admin a sa salle, sans dessin. */
const DESSINS: Record<string, { height: number; src: string; width: number }> = {
	'/bibliotheque-de-jeux': { height: 186, src: '/assets/dessins/des.webp', width: 150 },
	'/carte': { height: 300, src: '/assets/dessins/tablee.webp', width: 340 },
	'/contact': { height: 400, src: '/assets/dessins/taverne.webp', width: 480 },
	'/evenements': { height: 87, src: '/assets/dessins/dragon.webp', width: 93 },
	'/qui-sommes-nous': { height: 614, src: '/assets/dessins/nain.webp', width: 538 },
}

/** Sur combien de sixièmes de la largeur s'étend une salle : par rangées de trois, sans jamais en laisser une seule. */
const travee = (i: number, n: number) => {
	const seules = n % 3 === 0 ? 0 : n % 3 === 2 ? 2 : 4
	return n < 3 ? 6 / n : i >= n - seules ? 3 : 2
}

/** La barre de parchemin en haut de chaque page, et sur petit écran le menu qui s'ouvre en grand. */
export default function Menu({
	children,
	entrees,
	reserver,
	telephone,
}: {
	/** l'état du bar, montré au bas du menu ouvert */
	children: ReactNode
	entrees: Entree[]
	reserver: string
	telephone?: string | null
}) {
	const ici = usePathname()
	const volet = useRef<HTMLDialogElement>(null)
	/** compte les ouvertures : le plan se retrace à chaque fois */
	const [ouvert, setOuvert] = useState(0)
	const fermer = () => volet.current?.close()
	const liens = entrees.filter(e => e.lien)
	const salles = liens.filter(e => e.lien !== '/reservation')
	const page = ici.startsWith('/soirees') ? '/evenements' : ici.startsWith('/battle') ? '/carte' : ici
	const courant = (lien?: string | null) => (lien && lien !== '/' && page.startsWith(lien) ? 'page' : undefined)

	// changer de page referme le menu
	useEffect(fermer, [ici])

	const logo = (
		<Link href="/" className="barre-logo" aria-label="La Taverne des Aventuriers, accueil" onClick={fermer}>
			<Image src="/assets/images/LTDALogo.webp" alt="" width={85} height={60} priority />
		</Link>
	)
	const reservation = (
		<Lien lien="/reservation" className="bouton bouton-plein" aria-current={courant('/reservation')} onClick={fermer}>
			{reserver}
		</Lien>
	)
	return (
		<header className="barre">
			<div className="barre-feuille">
				{logo}
				<nav aria-label="Menu principal" className="barre-liens">
					<ul>
						{salles.map(e => (
							<li key={e.id ?? e.texte}>
								<Lien lien={e.lien as string} aria-current={courant(e.lien)}>
									{e.texte}
								</Lien>
							</li>
						))}
					</ul>
				</nav>
				{reservation}
				<button
					type="button"
					className="barre-menu"
					aria-haspopup="dialog"
					onClick={() => {
						setOuvert(n => n + 1)
						volet.current?.showModal()
					}}
				>
					<Icone nom="menu" taille={28} />
					<span>Menu</span>
				</button>
			</div>
			<dialog ref={volet} className="volet" aria-label="Menu">
				<div className="volet-haut">
					{logo}
					<button type="button" className="barre-menu" onClick={fermer}>
						<Icone nom="fermer" taille={28} />
						<span>Fermer</span>
					</button>
				</div>
				<nav aria-label="Toutes les pages">
					{ouvert > 0 && (
						<Piece key={ouvert} prete angles="ronds" porte={0.5}>
							{salles.map((e, i) => (
								<Lien
									key={e.id ?? e.texte}
									lien={e.lien as string}
									className="salle"
									data-travee={travee(i, salles.length)}
									aria-current={courant(e.lien)}
									onClick={fermer}
								>
									<Titre as="span" texte={e.texte} />
									{DESSINS[e.lien as string] && (
										<Image {...DESSINS[e.lien as string]} alt="" sizes="10rem" className="dessin" />
									)}
								</Lien>
							))}
						</Piece>
					)}
				</nav>
				<div className="volet-bas">
					{reservation}
					{children}
					{telephone && (
						<a href={`tel:${telephone.replace(/\s/g, '')}`} className="volet-tel">
							<Icone nom="telephone" />
							{telephone}
						</a>
					)}
				</div>
			</dialog>
		</header>
	)
}
