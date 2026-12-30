'use client'
import { useEffect, useId, useRef, useState } from 'react'
import { IMAGES } from '@/payload/rayons'
import { appeler, envoyerImage, messageDe } from './appeler'

const LANCE = 'taverne-duel-lance'
type Cote = 'droite' | 'gauche'
export type Champion = { etoiles: number; image?: string | null; nom: string; points: number; vraiNom: string }
export type DuelDuMois = { droite: Champion; duel: 'cocktails' | 'mocktails'; gauche: Champion; nom: string }

/** Le duel du mois : un verre servi, un point. Et quand le mois se termine, le suivant se prépare ici. */
export function Duel({ droite, duel, gauche, nom }: DuelDuMois) {
	const [points, setPoints] = useState({ droite: droite.points, gauche: gauche.points })
	const [erreur, setErreur] = useState('')
	const [suite, setSuite] = useState(false)
	const [lance, setLance] = useState(false)
	// la page se recharge après un nouveau duel : c'est elle qui le confirme
	useEffect(() => {
		if (sessionStorage.getItem(LANCE) !== duel) return
		sessionStorage.removeItem(LANCE)
		setLance(true)
	}, [duel])
	const champions = { droite, gauche }
	const total = points.gauche + points.droite

	const ajouter = async (cote: Cote, plus: number) => {
		setErreur('')
		// le chiffre bouge tout de suite ; la base donne ensuite le vrai, si quelqu'un d'autre compte en même temps
		setPoints(p => ({ ...p, [cote]: Math.max(0, p[cote] + plus) }))
		try {
			const { points: vrai } = await appeler<{ points: number }>('/taverne/point', { cote, duel, plus })
			setPoints(p => ({ ...p, [cote]: vrai }))
		} catch (e) {
			setPoints(p => ({ ...p, [cote]: Math.max(0, p[cote] - plus) }))
			setErreur(messageDe(e))
		}
	}

	return (
		<article className="lt-duel">
			<header>
				<h3>{nom}</h3>
				<a href={`/admin/globals/battle-${duel}`}>Noms, recettes, dessins</a>
			</header>
			<div className="lt-duel-cotes">
				{(['gauche', 'droite'] as const).map(cote => (
					<div key={cote} className={points[cote] * 2 > total ? 'mene' : undefined}>
						{champions[cote].image ? (
							// biome-ignore lint/performance/noImgElement: l'admin montre la vignette telle qu'elle est rangée
							<img src={champions[cote].image} alt="" />
						) : (
							<span className="lt-duel-vide" />
						)}
						<b>{champions[cote].nom}</b>
						<small>
							{champions[cote].etoiles
								? `${champions[cote].etoiles} victoire${champions[cote].etoiles > 1 ? 's' : ''} d’affilée`
								: 'Nouveau venu'}
						</small>
						<div className="lt-compteur">
							<button
								type="button"
								onClick={() => ajouter(cote, -1)}
								disabled={!points[cote]}
								aria-label={`Enlever un point à ${champions[cote].nom}`}
							>
								−
							</button>
							<output aria-live="polite">{points[cote]}</output>
							<button
								type="button"
								className="plus"
								onClick={() => ajouter(cote, 1)}
								aria-label={`Ajouter un point à ${champions[cote].nom}`}
							>
								+
							</button>
						</div>
					</div>
				))}
			</div>
			<div className="lt-duel-barre" aria-hidden="true">
				<i style={{ width: `${total ? (points.gauche / total) * 100 : 50}%` }} />
			</div>
			{erreur ? <p className="lt-erreur">{erreur}</p> : null}
			{lance ? (
				<p className="lt-ok" role="status">
					Le nouveau duel est lancé, et sur le site.{' '}
					<a href={`/admin/globals/battle-${duel}/versions`}>Revenir à l’ancien</a>
				</p>
			) : null}
			<button type="button" className="lt-discret" onClick={() => setSuite(true)}>
				Le mois est fini : préparer le duel suivant
			</button>
			{suite ? <DuelSuivant duel={duel} champions={champions} points={points} fermer={() => setSuite(false)} /> : null}
		</article>
	)
}

function DuelSuivant({
	champions,
	duel,
	fermer,
	points,
}: {
	champions: Record<Cote, Champion>
	duel: string
	fermer: () => void
	points: Record<Cote, number>
}) {
	const [gagnant, setGagnant] = useState<Cote>(points.droite > points.gauche ? 'droite' : 'gauche')
	const [nom, setNom] = useState('')
	const [ingredients, setIngredients] = useState('')
	const [fichier, setFichier] = useState<File | null>(null)
	const [envoi, setEnvoi] = useState(false)
	const [erreur, setErreur] = useState('')
	const boite = useRef<HTMLDialogElement>(null)
	const id = useId()
	useEffect(() => boite.current?.showModal(), [])

	const lancer = async () => {
		setEnvoi(true)
		setErreur('')
		try {
			let image: number | undefined
			if (fichier) image = await envoyerImage(fichier, nom.trim())
			const contre = [champions.gauche.vraiNom, champions.droite.vraiNom]
			await appeler('/taverne/nouveau-duel', { contre, duel, gagnant, image, ingredients, nom })
			sessionStorage.setItem(LANCE, duel)
			window.location.reload()
		} catch (e) {
			setErreur(messageDe(e))
			setEnvoi(false)
		}
	}

	return (
		<dialog ref={boite} className="lt-boite" onClose={fermer} aria-labelledby={`${id}-titre`}>
			<form
				onSubmit={e => {
					e.preventDefault()
					void lancer()
				}}
			>
				<h2 id={`${id}-titre`}>Le duel suivant</h2>
				<fieldset>
					<legend>Qui a gagné ?</legend>
					{(['gauche', 'droite'] as const).map(c => (
						<label key={c} className="lt-choix">
							<input type="radio" name="gagnant" checked={gagnant === c} onChange={() => setGagnant(c)} />
							<span>
								<b>{champions[c].nom}</b>
								{points[c]} points
							</span>
						</label>
					))}
				</fieldset>
				<label htmlFor={`${id}-nom`}>Son nouvel adversaire</label>
				<input id={`${id}-nom`} type="text" required value={nom} onChange={e => setNom(e.target.value)} />
				<label htmlFor={`${id}-recette`}>
					Ingrédients <small>un par ligne</small>
				</label>
				<textarea id={`${id}-recette`} rows={5} value={ingredients} onChange={e => setIngredients(e.target.value)} />
				<label htmlFor={`${id}-image`}>
					Son dessin <small>facultatif, vous pourrez l’ajouter plus tard</small>
				</label>
				<input
					id={`${id}-image`}
					type="file"
					accept={IMAGES.join()}
					onChange={e => setFichier(e.target.files?.[0] ?? null)}
				/>
				<p className="lt-note">
					{champions[gagnant].nom} gagne une étoile, les deux compteurs repartent de zéro. L’ancien duel reste dans
					l’historique.
				</p>
				{erreur ? <p className="lt-erreur">{erreur}</p> : null}
				<footer>
					<button type="button" className="lt-discret" onClick={() => boite.current?.close()}>
						Annuler
					</button>
					<button type="submit" className="lt-bouton lt-bouton--plein" disabled={envoi || !nom.trim()}>
						{envoi ? 'Un instant…' : 'Lancer le duel'}
					</button>
				</footer>
			</form>
		</dialog>
	)
}
