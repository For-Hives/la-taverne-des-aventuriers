'use client'
import { useRouter } from 'next/navigation'
import { useId, useState } from 'react'
import { direPlage, jourDe, nomDuJour } from '@/lib/horaires'
import { appeler, messageDe } from './appeler'

const jour = (iso?: string | null) => (iso ? iso.slice(0, 10) : '')
const enDate = (j: string) => (j ? `${j}T12:00:00.000Z` : null)
const dire = (iso: string) =>
	new Date(iso).toLocaleDateString('fr-FR', {
		day: 'numeric',
		month: 'long',
		timeZone: 'Europe/Paris',
		weekday: 'long',
	})

/** Le bandeau en haut du site. */
export function Annonce({ active, jusquau, texte }: { active: boolean; jusquau?: string | null; texte: string }) {
	const [mots, setMots] = useState(texte)
	const [fin, setFin] = useState(jour(jusquau))
	const [enLigne, setEnLigne] = useState(active ? texte : '')
	// ce que le site a reçu, pas ce qu'on est en train d'écrire
	const [jusque, setJusque] = useState(jour(jusquau))
	const [message, setMessage] = useState('')
	const [erreur, setErreur] = useState('')
	const id = useId()
	const finie = enLigne && jusque && jusque < jourDe(new Date())

	const envoyer = async (allumer: boolean) => {
		setErreur('')
		setMessage('')
		try {
			await appeler('/taverne/annonce', { active: allumer, jusquau: enDate(fin), texte: mots })
			setEnLigne(allumer ? mots : '')
			setJusque(allumer ? fin : '')
			if (!allumer) {
				setMots('')
				setFin('')
			}
			setMessage(
				!allumer
					? 'Elle n’est plus sur le site.'
					: fin
						? `Elle est en haut du site, jusqu’au ${dire(`${fin}T12:00:00Z`)} compris.`
						: 'Elle est en haut du site, jusqu’à ce que vous l’enleviez.'
			)
		} catch (e) {
			setErreur(messageDe(e))
		}
	}
	return (
		<form
			className="lt-formulaire"
			onSubmit={e => {
				e.preventDefault()
				void envoyer(true)
			}}
		>
			<label htmlFor={id}>
				En haut du site{' '}
				<small>
					{finie
						? `Terminée depuis le ${dire(`${jusque}T12:00:00Z`)} : elle n’est plus sur le site`
						: enLigne
							? `En ligne en ce moment${jusque ? '' : ', sans date de fin'}`
							: 'Rien d’affiché en ce moment'}
				</small>
			</label>
			<input
				id={id}
				type="text"
				maxLength={140}
				placeholder="Complet samedi, on se retrouve dimanche dès 15 h !"
				value={mots}
				onChange={e => setMots(e.target.value)}
			/>
			<div className="lt-formulaire-ligne">
				<label htmlFor={`${id}-fin`}>Jusqu’au</label>
				<input
					id={`${id}-fin`}
					type="date"
					min={jourDe(new Date())}
					value={fin}
					onChange={e => {
						setFin(e.target.value)
						setErreur('')
					}}
				/>
				<button type="submit" className="lt-bouton" disabled={!mots.trim()}>
					{enLigne ? 'Mettre à jour' : 'Afficher'}
				</button>
				{enLigne ? (
					<button type="button" className="lt-discret" onClick={() => envoyer(false)}>
						Enlever
					</button>
				) : null}
			</div>
			<small>Sans date, elle reste jusqu’à ce que vous l’enleviez.</small>
			<p className={erreur ? 'lt-erreur' : 'lt-ok'} aria-live="polite">
				{erreur || message}
			</p>
		</form>
	)
}

export type Exception = {
	a?: string | null
	de?: string | null
	au?: string | null
	du: string
	id?: string | null
	motif: string
	ouvert?: boolean | null
}

/** « On ferme samedi » : le jour, la raison, c'est tout. */
export function Fermetures({ fermes, prevues }: { fermes: string[]; prevues: Exception[] }) {
	const [du, setDu] = useState('')
	const [au, setAu] = useState('')
	const [motif, setMotif] = useState('')
	const [erreur, setErreur] = useState('')
	const [message, setMessage] = useState('')
	const [soirees, setSoirees] = useState<{ id: number; titre: string }[]>([])
	const id = useId()
	const routeur = useRouter()
	const deja = du && (!au || au === du) && fermes.includes(nomDuJour(du)) ? nomDuJour(du) : ''

	const faire = async (chemin: string, corps: unknown, ensuite: string) => {
		setErreur('')
		setMessage('')
		setSoirees([])
		try {
			const recu = await appeler<{ soirees?: typeof soirees }>(chemin, corps)
			setSoirees(recu.soirees ?? [])
			setMessage(ensuite)
			setDu('')
			setAu('')
			setMotif('')
			routeur.refresh()
		} catch (e) {
			setErreur(messageDe(e))
		}
	}
	return (
		<form
			className="lt-formulaire"
			onSubmit={e => {
				e.preventDefault()
				void faire(
					'/taverne/fermeture',
					{ au: enDate(au), du: enDate(du), motif },
					'C’est noté, et écrit sur la page Contact.'
				)
			}}
		>
			<label htmlFor={id}>
				La raison <small>Vacances, privatisation…</small>
			</label>
			<input
				id={id}
				type="text"
				placeholder="Congés d’hiver"
				required
				value={motif}
				onChange={e => setMotif(e.target.value)}
			/>
			<div className="lt-formulaire-ligne">
				<label htmlFor={`${id}-du`}>Le</label>
				<input
					id={`${id}-du`}
					type="date"
					required
					value={du}
					onChange={e => {
						setDu(e.target.value)
						setErreur('')
					}}
				/>
				<label htmlFor={`${id}-au`}>jusqu’au</label>
				<input
					id={`${id}-au`}
					type="date"
					min={du}
					value={au}
					onChange={e => {
						setAu(e.target.value)
						setErreur('')
					}}
				/>
				<button type="submit" className="lt-bouton" disabled={!du || !motif.trim()}>
					Fermer
				</button>
			</div>
			<small>Un seul jour ? Laissez « jusqu’au » vide.</small>
			<p className={erreur ? 'lt-erreur' : 'lt-ok'} aria-live="polite">
				{erreur || message || (deja ? `Le ${deja} est déjà fermé toutes les semaines : rien à faire.` : '')}
			</p>
			{soirees.length ? (
				<p className="lt-alerte" role="status">
					Mais l’agenda annonce encore, pendant la fermeture :{' '}
					{soirees.map((s, i) => (
						<span key={s.id}>
							{i ? ', ' : ''}
							<a href={`/admin/collections/evenements/${s.id}`}>{s.titre}</a>
						</span>
					))}
					. Pensez à changer la date, ou à retirer du site.
				</p>
			) : null}
			{prevues.length ? (
				<ul className="lt-prevues">
					{prevues.map(e => (
						<li key={e.id ?? e.du}>
							<span>
								<b>{e.motif}</b> {dire(e.du)}
								{e.au && jour(e.au) !== jour(e.du) ? ` au ${dire(e.au)}` : ''}
								{e.ouvert ? ` : ouvert de ${direPlage(e)}` : ''}
							</span>
							<button
								type="button"
								className="lt-discret"
								onClick={() => faire('/taverne/rouvrir', { id: e.id }, 'C’est enlevé.')}
							>
								Enlever
							</button>
						</li>
					))}
				</ul>
			) : null}
		</form>
	)
}
