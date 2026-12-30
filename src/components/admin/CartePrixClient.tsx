'use client'
import { useId, useMemo, useRef, useState } from 'react'
import { correspond, sansAccent } from '@/lib/chercher'
import { etonnant } from '@/lib/produits'
import { deuxPrix, RAYONS, type Rayon } from '@/payload/rayons'
import type { Produit } from '@/payload-types'
import { appeler, messageDe } from './appeler'

export type Article = Pick<Produit, 'id' | 'nom' | 'prix' | 'rayon'> &
	Partial<Pick<Produit, 'cache' | 'epuise' | 'prixGrand'>>

const nomDuRayon = (r: string) => RAYONS.find(x => x.value === r)?.label ?? r
/** « 8,5 », « 8.50 € » → 8.5 */
const lirePrix = (t: string): number | null => {
	const n = Number(t.replace(/[€\s]/g, '').replace(',', '.'))
	return t.trim() && Number.isFinite(n) && n >= 0 && n < 1000 ? Math.round(n * 100) / 100 : null
}
const ecrirePrix = (n?: number | null) =>
	n == null ? '' : n.toLocaleString('fr-FR', { minimumFractionDigits: Number.isInteger(n) ? 0 : 2 })

/** Un seul champ : ça passe même si quelqu'un a la fiche ouverte, qui gardera ce changement en enregistrant. */
const ecrire = (id: number, champs: Partial<Article>) =>
	appeler(`/produits/${id}?overrideLock=true&depth=0`, champs, 'PATCH')

/** « bière », « vin » : on cherche aussi le nom du rayon. */
const repond = (a: Article, c: string) => correspond(`${a.nom} ${nomDuRayon(a.rayon)}`, c)

/** Une case de prix : elle s'enregistre quand on la quitte ou qu'on appuie sur Entrée. */
function Prix({
	article,
	champ,
	nom,
	onChange,
}: {
	article: Article
	champ: 'prix' | 'prixGrand'
	nom?: string
	onChange: (a: Partial<Article>) => void
}) {
	const depart = ecrirePrix(article[champ])
	const [texte, setTexte] = useState(depart)
	const [etat, setEtat] = useState<'' | 'erreur' | 'ok'>('')
	const [erreur, setErreur] = useState('')
	const [avant, setAvant] = useState<string | null>(null)
	const id = useId()

	const [sur, setSur] = useState<number | null>(null)
	const garder = async (voulu = texte, certain = false) => {
		if (voulu === depart) return
		const prix = lirePrix(voulu)
		if (prix === null) {
			setErreur('Un nombre, comme 8,50')
			setEtat('erreur')
			return
		}
		if (!certain && etonnant(prix, article[champ])) {
			setErreur('')
			setSur(prix)
			return
		}
		setSur(null)
		try {
			await ecrire(article.id, { [champ]: prix })
			onChange({ [champ]: prix })
			setTexte(ecrirePrix(prix))
			setErreur('')
			setAvant(voulu === avant ? null : depart)
			setEtat('ok')
		} catch (e) {
			setErreur(messageDe(e))
			setEtat('erreur')
		}
	}
	return (
		<span className={`lt-prix ${etat}`}>
			{nom ? <label htmlFor={id}>{nom}</label> : null}
			<span>
				<input
					id={id}
					type="text"
					inputMode="decimal"
					aria-label={nom ? undefined : `Prix de ${article.nom}`}
					value={texte}
					onChange={e => {
						setTexte(e.target.value)
						setEtat('')
						setSur(null)
					}}
					onFocus={e => e.target.select()}
					onBlur={() => garder()}
					onKeyDown={e => {
						if (e.key === 'Enter') e.currentTarget.blur()
						if (e.key === 'Escape') {
							setTexte(depart)
							setSur(null)
						}
					}}
				/>
				€
			</span>
			<small aria-live="polite">
				{etat === 'ok' ? 'En ligne' : erreur}
				{sur === null ? null : (
					<>
						{sur ? `${ecrirePrix(sur)} €` : 'Gratuit'}, au lieu de {depart} € ?
						<span className="lt-oui-non">
							<button type="button" className="lt-bouton lt-bouton--petit" onClick={() => garder(texte, true)}>
								Oui
							</button>
							<button
								type="button"
								className="lt-bouton lt-bouton--petit"
								onClick={() => {
									setTexte(depart)
									setSur(null)
								}}
							>
								Non
							</button>
						</span>
					</>
				)}
				{etat === 'ok' && avant ? (
					<>
						{', avant : '}
						{avant} €{' '}
						<button type="button" className="lt-discret" onClick={() => garder(avant, true)}>
							Remettre
						</button>
					</>
				) : null}
			</small>
		</span>
	)
}

function LignePrix({ article, onChange }: { article: Article; onChange: (a: Partial<Article>) => void }) {
	const noms = deuxPrix(article.rayon)
	return (
		<>
			<Prix article={article} champ="prix" nom={noms?.[0]} onChange={onChange} />
			{noms ? <Prix article={article} champ="prixGrand" nom={noms[1]} onChange={onChange} /> : null}
		</>
	)
}

/** « Il n'y en a plus » : c'est écrit sur la carte du site jusqu'à ce qu'on décoche. */
function Epuise({ article, onChange }: { article: Article; onChange: (a: Partial<Article>) => void }) {
	const [message, setMessage] = useState('')
	const [rate, setRate] = useState(false)
	return (
		<label className="lt-coche">
			<input
				type="checkbox"
				checked={Boolean(article.epuise)}
				onChange={async () => {
					const epuise = !article.epuise
					onChange({ epuise })
					setMessage('')
					setRate(false)
					try {
						await ecrire(article.id, { epuise })
						setMessage(epuise ? 'C’est écrit sur le site, jusqu’à ce que vous décochiez' : 'De nouveau en vente')
					} catch (e) {
						onChange({ epuise: !epuise })
						setRate(true)
						setMessage(messageDe(e))
					}
				}}
			/>
			Épuisé
			<small aria-live="polite" className={rate ? 'lt-erreur' : undefined}>
				{message}
			</small>
		</label>
	)
}

/** Sur l'accueil : trois lettres du nom, le prix apparaît, on le change. */
export function ChercherPrix({ produits }: { produits: Article[] }) {
	const [articles, setArticles] = useState(produits)
	const [cherche, setCherche] = useState('')
	const id = useId()
	const trouves = useMemo(() => {
		const c = sansAccent(cherche.trim())
		return c.length < 2 ? [] : articles.filter(p => repond(p, c)).slice(0, 12)
	}, [articles, cherche])
	return (
		<div className="lt-chercher">
			<label htmlFor={id}>Quelle boisson, quel plat ?</label>
			<input
				id={id}
				type="search"
				placeholder="Dragon, cidre, planche…"
				value={cherche}
				onChange={e => setCherche(e.target.value)}
			/>
			{trouves.length ? (
				<ul>
					{trouves.map(a => (
						<li key={a.id}>
							<span>
								<b>{a.nom}</b>
								<small>{nomDuRayon(a.rayon)}</small>
							</span>
							<LignePrix
								article={a}
								onChange={c => setArticles(l => l.map(x => (x.id === a.id ? { ...x, ...c } : x)))}
							/>
							<Epuise article={a} onChange={c => setArticles(l => l.map(x => (x.id === a.id ? { ...x, ...c } : x)))} />
						</li>
					))}
				</ul>
			) : (
				<p>
					{cherche.trim().length < 2
						? `${articles.length} boissons et plats sur la carte.`
						: 'Rien à ce nom sur la carte.'}
				</p>
			)}
		</div>
	)
}

export function TouteLaCarte({ produits }: { produits: Article[] }) {
	const [articles, setArticles] = useState(produits)
	const [cherche, setCherche] = useState('')
	const [erreur, setErreur] = useState('')
	const c = sansAccent(cherche.trim())
	const changer = (id: number, plus: Partial<Article>) =>
		setArticles(l => l.map(x => (x.id === id ? { ...x, ...plus } : x)))

	const basculer = async (a: Article) => {
		setErreur('')
		changer(a.id, { cache: !a.cache })
		try {
			await ecrire(a.id, { cache: !a.cache })
		} catch (e) {
			changer(a.id, { cache: a.cache })
			setErreur(messageDe(e))
		}
	}
	const deplacer = async (rayon: Rayon, id: number, pas: -1 | 1) => {
		const dedans = articles.filter(a => a.rayon === rayon)
		const i = dedans.findIndex(a => a.id === id)
		const j = i + pas
		if (j < 0 || j >= dedans.length) return
		const avant = articles
		;[dedans[i], dedans[j]] = [dedans[j], dedans[i]]
		setErreur('')
		setArticles([...articles.filter(a => a.rayon !== rayon), ...dedans])
		try {
			await appeler('/taverne/ordre', { ids: dedans.map(a => a.id) })
		} catch (e) {
			setArticles(avant)
			setErreur(messageDe(e))
		}
	}

	return (
		<div className="lt-carte">
			<input
				type="search"
				className="lt-carte-filtre"
				aria-label="Chercher sur la carte"
				placeholder="Chercher : dragon, cidre, planche…"
				value={cherche}
				onChange={e => setCherche(e.target.value)}
			/>
			{erreur ? (
				<p className="lt-erreur" role="alert">
					{erreur}
				</p>
			) : null}
			{c && !articles.some(a => repond(a, c)) && !RAYONS.some(r => correspond(r.label, c)) ? (
				<p className="lt-vide">
					Rien à ce nom. Pour l’ajouter, revenez à toute la carte, puis « Ajouter ici » dans le bon rayon.{' '}
					<button type="button" className="lt-bouton lt-bouton--petit" onClick={() => setCherche('')}>
						Toute la carte
					</button>
				</p>
			) : null}
			{RAYONS.map(r => {
				// « bière » montre ces rayons en entier : on peut y ranger, et y ajouter
				const entier = !c || correspond(r.label, c)
				const dedans = articles.filter(a => a.rayon === r.value && (entier || repond(a, c)))
				if (!entier && !dedans.length) return null
				return (
					<section key={r.value} aria-labelledby={`rayon-${r.value}`}>
						<h2 id={`rayon-${r.value}`}>{r.label}</h2>
						<ul>
							{dedans.map((a, i) => (
								<li key={a.id} className={a.cache ? 'cache' : a.epuise ? 'epuise' : undefined}>
									<span className="lt-ordre">
										<button
											type="button"
											disabled={!entier || i === 0}
											onClick={() => deplacer(r.value, a.id, -1)}
											aria-label={`Monter ${a.nom}`}
										>
											↑
										</button>
										<button
											type="button"
											disabled={!entier || i === dedans.length - 1}
											onClick={() => deplacer(r.value, a.id, 1)}
											aria-label={`Descendre ${a.nom}`}
										>
											↓
										</button>
									</span>
									<a href={`/admin/collections/produits/${a.id}`} title="Nom, description, image">
										{a.nom}
									</a>
									<LignePrix article={a} onChange={plus => changer(a.id, plus)} />
									<Epuise article={a} onChange={plus => changer(a.id, plus)} />
									<label className="lt-coche">
										<input type="checkbox" checked={!a.cache} onChange={() => basculer(a)} />
										Sur la carte
									</label>
								</li>
							))}
						</ul>
						{entier ? (
							<AjouterArticle
								rayon={r.value}
								cher={Math.max(
									0,
									...articles.filter(a => a.rayon === r.value).flatMap(a => [a.prix, a.prixGrand ?? 0])
								)}
								ordre={articles.filter(a => a.rayon === r.value).length}
								onAjout={a => setArticles(l => [...l, a])}
							/>
						) : null}
					</section>
				)
			})}
		</div>
	)
}

function AjouterArticle({
	cher,
	onAjout,
	ordre,
	rayon,
}: {
	/** le prix le plus haut du rayon : bien au-dessus, il manque sans doute une virgule */
	cher: number
	onAjout: (a: Article) => void
	ordre: number
	rayon: Rayon
}) {
	/** les prix étonnants déjà montrés : ajouter une seconde fois, c'est dire oui */
	const [relus, setRelus] = useState('')
	const [ouvert, setOuvert] = useState(false)
	const [ajoute, setAjoute] = useState<Article | null>(null)
	const [nom, setNom] = useState('')
	const [prix, setPrix] = useState('')
	const [grand, setGrand] = useState('')
	const [erreur, setErreur] = useState('')
	const noms = deuxPrix(rayon)
	const champ = useRef<HTMLInputElement>(null)
	if (!ouvert)
		return (
			<>
				{ajoute ? (
					<p className="lt-ok" role="status">
						{ajoute.nom} est sur la carte.{' '}
						<a href={`/admin/collections/produits/${ajoute.id}`}>Écrire sa description, ajouter une image</a>
					</p>
				) : null}
				<button
					type="button"
					className="lt-discret"
					onClick={() => {
						setOuvert(true)
						requestAnimationFrame(() => champ.current?.focus())
					}}
				>
					+ Ajouter ici
				</button>
			</>
		)
	return (
		<form
			className="lt-ajout"
			onSubmit={async e => {
				e.preventDefault()
				const p = lirePrix(prix)
				const g = grand.trim() ? lirePrix(grand) : undefined
				if (p === null || g === null) {
					setErreur('Le prix est un nombre, comme 8,50')
					return
				}
				const hauts = [p, g ?? 0].filter(n => (cher ? n > cher * 2 : etonnant(n)) || !p)
				if (hauts.length && relus !== `${prix}|${grand}`) {
					setRelus(`${prix}|${grand}`)
					setErreur(`${p ? hauts.map(n => `${ecrirePrix(n)} €`).join(' et ') : 'Gratuit'}, c’est bien ça ?`)
					return
				}
				try {
					const { doc } = await appeler<{ doc: Article }>('/produits', {
						nom: nom.trim(),
						ordre,
						prix: p,
						prixGrand: g,
						rayon,
					})
					onAjout(doc)
					setAjoute(doc)
					setNom('')
					setPrix('')
					setGrand('')
					setRelus('')
					setErreur('')
					setOuvert(false)
				} catch (err) {
					setErreur(messageDe(err))
				}
			}}
		>
			<input
				ref={champ}
				type="text"
				aria-label="Nom"
				placeholder="Nom"
				required
				value={nom}
				onChange={e => setNom(e.target.value)}
			/>
			<input
				type="text"
				inputMode="decimal"
				aria-label={noms ? `Prix, ${noms[0].toLowerCase()}` : 'Prix'}
				placeholder={noms?.[0] ?? 'Prix'}
				required
				value={prix}
				onChange={e => setPrix(e.target.value)}
			/>
			{noms ? (
				<input
					type="text"
					inputMode="decimal"
					aria-label={`Prix, ${noms[1].toLowerCase()}`}
					placeholder={noms[1]}
					value={grand}
					onChange={e => setGrand(e.target.value)}
				/>
			) : null}
			<button type="submit" className="lt-bouton lt-bouton--plein lt-bouton--petit" disabled={!nom.trim() || !prix}>
				{relus && relus === `${prix}|${grand}` ? 'Oui, ajouter à la carte' : 'Ajouter à la carte'}
			</button>
			<button type="button" className="lt-discret" onClick={() => setOuvert(false)}>
				Annuler
			</button>
			{erreur ? <p className="lt-erreur">{erreur}</p> : null}
		</form>
	)
}
