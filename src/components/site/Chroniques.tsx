'use client'

import Link from 'next/link'
import { useState } from 'react'
import type { Image } from '@/lib/cms'
import { Photo } from './Soiree'
import Titre, { Phrase } from './Titre'

type Chronique = { adresse: string; affiche: Image | null; genre: string; jour: string; quand: string; titre: string }
/** Les plus récentes montrent leur affiche ; les autres tiennent sur une ligne. */
const AFFICHES = 6
const LIGNES = 18

/** Les soirées passées, triées par genre. Toutes sont dans la page, pour les moteurs et sans JavaScript. */
export default function Chroniques({
	genres,
	soirees,
}: {
	genres: { nom: string; valeur: string }[]
	soirees: Chronique[]
}) {
	const [genre, setGenre] = useState('')
	const [tout, setTout] = useState(false)
	const choisies = genre ? soirees.filter(s => s.genre === genre) : soirees
	const registre = choisies.slice(AFFICHES)
	const presents = genres.map(g => ({ ...g, n: soirees.filter(s => s.genre === g.valeur).length })).filter(g => g.n > 0)
	const choisir = (valeur: string) => {
		setGenre(valeur)
		setTout(false)
	}
	return (
		<>
			<fieldset className="filtres">
				<legend className="muet">Montrer un genre de soirée</legend>
				<button type="button" aria-pressed={!genre} onClick={() => choisir('')}>
					Toutes <small>{soirees.length}</small>
				</button>
				{presents.map(g => (
					<button key={g.valeur} type="button" aria-pressed={genre === g.valeur} onClick={() => choisir(g.valeur)}>
						{g.nom} <small>{g.n}</small>
					</button>
				))}
			</fieldset>
			<div className="grille grille-six">
				{choisies.slice(0, AFFICHES).map(s => (
					<Link key={s.adresse} href={`/evenements/${s.adresse}`} className="carton">
						<span className="affiche">
							{s.affiche && <Photo image={s.affiche} sizes="(max-width: 599px) 44vw, 14rem" />}
						</span>
						<time dateTime={s.jour}>{s.quand}</time>
						<Titre as="span" className="carton-titre" texte={s.titre} />
					</Link>
				))}
			</div>
			{registre.length > 0 && (
				<div className="registre">
					{registre.map((s, i) => (
						<Link key={s.adresse} href={`/evenements/${s.adresse}`} hidden={!tout && i >= LIGNES} prefetch={false}>
							<time dateTime={s.jour}>{s.quand}</time>
							<span>
								<Phrase texte={s.titre} />
							</span>
						</Link>
					))}
				</div>
			)}
			{!tout && registre.length > LIGNES && (
				<div className="boutons">
					<button type="button" className="bouton" onClick={() => setTout(true)}>
						Voir les {registre.length - LIGNES} plus anciennes
					</button>
				</div>
			)}
		</>
	)
}
