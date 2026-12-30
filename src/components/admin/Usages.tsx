import type { UIFieldServerProps } from 'payload'
import { usages } from '@/payload/usages'

/** Sur la fiche d'une image : les endroits où elle est montrée, d'où on la change. */
export async function Usages({ id, req }: UIFieldServerProps) {
	if (!id || !req.user) return null
	const ou = await usages(Number(id), req)
	return (
		<div className="lt-usages">
			<h3>Où elle est montrée</h3>
			{ou.length ? (
				<>
					<p>Pour la changer, ouvrez l’endroit et choisissez-en une autre.</p>
					<ul>
						{ou.map(({ href, mot }) => (
							<li key={href}>
								<a href={href}>{mot.charAt(0).toUpperCase() + mot.slice(1)}</a>
							</li>
						))}
					</ul>
				</>
			) : (
				<p>Nulle part pour l’instant. Vous pouvez la supprimer : elle attendra dans la corbeille.</p>
			)}
		</div>
	)
}
