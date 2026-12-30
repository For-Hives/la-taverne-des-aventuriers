import Link from 'next/link'
import type { ReactNode } from 'react'
import Icone, { type NomIcone } from './Icone'

const dehors = (lien: string) => /^(?:https?:)?\/\//.test(lien)

/** Un lien du site, d'un autre site, un numéro ou une adresse e-mail : la bonne balise dans tous les cas. */
export function Lien({
	children,
	className,
	lien,
	...reste
}: {
	'aria-current'?: 'page'
	'aria-hidden'?: boolean
	'aria-label'?: string
	children: ReactNode
	className?: string
	'data-travee'?: number
	lien: string
	onClick?: () => void
	tabIndex?: number
}) {
	if (dehors(lien))
		return (
			<a {...reste} href={lien} className={className} target="_blank" rel="noopener noreferrer">
				{children}
			</a>
		)
	if (/^(?:mailto:|tel:|#)/.test(lien))
		return (
			<a {...reste} href={lien} className={className}>
				{children}
			</a>
		)
	return (
		<Link {...reste} href={lien} className={className}>
			{children}
		</Link>
	)
}

/** `suite` : ce qu'un lecteur d'écran entend après les mots du bouton, quand plusieurs boutons disent la même chose. */
export default function Bouton({
	className = '',
	icone,
	lien,
	plein,
	suite,
	texte,
}: {
	className?: string
	icone?: NomIcone
	lien?: string | null
	plein?: boolean
	suite?: string
	texte?: string | null
}) {
	if (!lien || !texte) return null
	return (
		<Lien lien={lien} className={`bouton ${plein ? 'bouton-plein' : ''} ${className}`}>
			{icone && <Icone nom={icone} />}
			<span>
				{texte}
				{suite && <span className="muet"> : {suite}</span>}
			</span>
			{!icone && <Icone nom="fleche" taille={16} />}
		</Lien>
	)
}
