import type { Bloc, TexteRiche } from '@/lib/riche'
import { articles, blocs } from '@/lib/riche'
import Video from './Video'

const Blocs = ({ liste }: { liste: Bloc[] }) =>
	liste.map((b, i) =>
		b.type === 'video' ? (
			<Video key={b.id} id={b.id} />
		) : (
			<div
				// biome-ignore lint/suspicious/noArrayIndexKey: les blocs d'un texte n'ont pas d'autre identité que leur place
				key={i}
				className={b.titre ? 'bloc bloc-titre' : 'bloc'}
				// HTML produit par Payload à partir de l'éditeur, texte échappé
				dangerouslySetInnerHTML={{ __html: b.html }}
			/>
		)
	)

/** Un texte de l'éditeur. `liste` : une partie déjà découpée du même texte. */
export default function Prose({
	className = '',
	liste,
	texte,
}: {
	className?: string
	liste?: Bloc[]
	texte?: TexteRiche
}) {
	const tout = liste ?? blocs(texte)
	if (!tout.length) return null
	return (
		<div className={`prose ${className}`}>
			<Blocs liste={tout} />
		</div>
	)
}

/** Un long texte à intertitres : ses articles se rangent en colonnes sans jamais être coupés. */
export function Articles({ liste }: { liste: Bloc[] }) {
	const suite = articles(liste)
	return (
		<div className={`prose articles ${suite.length > 2 ? 'articles-larges' : ''}`}>
			{suite.map((a, i) => (
				// biome-ignore lint/suspicious/noArrayIndexKey: les articles d'un texte n'ont pas d'autre identité que leur place
				<div key={i} className="article">
					<Blocs liste={a} />
				</div>
			))}
		</div>
	)
}
