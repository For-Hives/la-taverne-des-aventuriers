import type { ElementType } from 'react'
import { lettres, type Morceau, marquees } from '@/lib/lettres'

/** Dans la lettre des titres, l'apostrophe se pose sur la boucle du « n » : elle s'en écarte un peu (« n’existe »). */
const aerer = (texte: string) =>
	texte.split(/(?<=n)(['’])/).map((t, i) =>
		i % 2 ? (
			// biome-ignore lint/suspicious/noArrayIndexKey: les morceaux d'un texte n'ont pas d'autre identité que leur place
			<span key={i} className="apostrophe">
				{t}
			</span>
		) : (
			t
		)
	)

const Morceaux = ({ liste }: { liste: Morceau[] }) =>
	liste.map((m, i) =>
		m.rouge ? (
			// biome-ignore lint/suspicious/noArrayIndexKey: les morceaux d'un texte n'ont pas d'autre identité que leur place
			<span key={i} className="rouge">
				{m.texte}
			</span>
		) : (
			aerer(m.texte)
		)
	)

/** Un titre dans la typographie du site, avec ses lettres rouges. */
export default function Titre({
	as: Balise = 'h2',
	className = '',
	id,
	texte,
	vierge,
}: {
	as?: ElementType
	className?: string
	id?: string
	texte?: string | null
	/** posé à même la carte : elle laisse le papier nu dessous */
	vierge?: boolean
}) {
	if (!texte?.trim()) return null
	return (
		<Balise id={id} data-vierge={vierge ? '' : undefined} className={`titre ${className}`}>
			<Morceaux liste={lettres(texte)} />
		</Balise>
	)
}

/** Une phrase où seules les lettres entourées d'étoiles sont rouges. */
export const Phrase = ({ texte }: { texte?: string | null }) => <Morceaux liste={marquees(texte)} />
