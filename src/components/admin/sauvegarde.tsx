'use client'
import { toast } from '@payloadcms/ui'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { POIDS_MAX } from '@/payload/rayons'
import { NOUVELLE } from './nouvelle'

/** La fiche s'enregistre seule moins d'une seconde après la dernière frappe (voir `autosave`) ; le temps que ça parte. */
const DELAI = 1300
/** Au-delà, on n'attend plus : on demande. */
const PATIENCE = 8000

type Demande = Parameters<typeof fetch>
/**
 * Ce que devient ce qu'on écrit. Un ordinateur lent envoie bien après `DELAI` : seule la comparaison de `fiche` (ce
 * qu'elle contient, voir Temoin.tsx) et de `garde` (ce qu'elle contenait au dernier envoi) dit si tout est parti.
 */
export const suivi: {
	/** où elle s'enregistre : « /api/evenements/3 » */
	adresse: string
	/** le dernier enregistrement a été refusé, ou n'est pas arrivé */
	echec: boolean
	/** cette fiche, ouverte ici : le serveur reconnaît la main qui écrit */
	ecran: string
	enRoute: number
	/** une image ouverte par-dessus la fiche a changé, et n'est pas gardée */
	fenetre: boolean
	fiche: string
	garde: string
	/** on a répondu « partir » : personne ne redemande */
	libre: boolean
	/** un envoi part, avec ce contenu ; sans contenu, on oublie tout ce qui a été tapé (voir frappe.ts) */
	part: ((envoye: unknown) => void) | null
	/** le dernier clic sur « Mettre en ligne » */
	publie: number
	/** la sauvegarde automatique à refaire */
	ratee: Demande | null
	/** ce que la dernière sauvegarde a rapporté des autres, et quand */
	recu: { quand: number; quoi: string[] }
	/** refusée parce que la session est finie */
	session: boolean
} = {
	adresse: '',
	echec: false,
	ecran: '',
	enRoute: 0,
	fenetre: false,
	fiche: '',
	garde: '',
	libre: false,
	part: null,
	publie: 0,
	ratee: null,
	recu: { quand: 0, quoi: [] },
	session: false,
}

const adresseDe = ([quoi]: Demande) => (quoi instanceof Request ? quoi.url : String(quoi))
const tropLourd = (corps: unknown) => {
	const fichier = corps instanceof FormData ? corps.get('file') : null
	return fichier instanceof File && fichier.size > POIDS_MAX
}
const seSauveSeule = () => Boolean(document.querySelector('.autosave'))

const contenuDe = ([, options]: Demande) =>
	JSON.parse(String((options?.body instanceof FormData && options.body.get('_payload')) || '{}'))

/** La même demande, gardée en brouillon au lieu d'être mise en ligne. */
function enBrouillon([quoi, options]: Demande): Demande {
	const adresse = new URL(adresseDe([quoi]), window.location.origin)
	adresse.searchParams.set('draft', 'true')
	adresse.searchParams.set('autosave', 'true')
	const corps = new FormData()
	if (options?.body instanceof FormData) for (const [cle, v] of options.body) corps.append(cle, v)
	corps.set('_payload', JSON.stringify({ ...contenuDe([quoi, options]), _status: 'draft' }))
	return [adresse.href, { ...options, body: corps }]
}

/** Le temps de voir qu'un texte vient de changer sous ses yeux. */
const COUP_D_OEIL = 2000
/** « Quelqu'un a changé cette fiche » : Relire la montre. */
export const A_RELIRE = 'lt-relire'

/**
 * Tout ce que l'admin demande au serveur passe par ici : on suit les enregistrements, et on dit en français ce que Payload
 * ne laisse pas choisir (connexion perdue, photo trop lourde, « Annuler mes changements », deux personnes au même endroit).
 */
export function suivreLesDemandes() {
	const vrai = window.fetch
	let annule = false
	const confirmer = (e: MouseEvent) => {
		// un vrai clic : ceux que nous refaisons (Veille.tsx, Soiree.tsx) datent du premier
		if (e.isTrusted && (e.target as HTMLElement).closest?.('#action-save')) suivi.publie = Date.now()
		const bouton = (e.target as HTMLElement).closest?.('#confirm-action')
		annule = Boolean(bouton?.closest('[id^="confirm-revert-"]'))
		if (annule) suivi.part?.(null)
	}
	const demander = async (...[quoi, options]: Demande) => {
		if (tropLourd(options?.body))
			return Response.json(
				{ errors: [{ message: 'Cette photo pèse plus de 25 Mo. Choisissez-en une plus légère.' }] },
				{ status: 413 }
			)
		try {
			const headers = new Headers(options?.headers ?? (quoi instanceof Request ? quoi.headers : undefined))
			headers.set('x-ecran', suivi.ecran)
			const reponse = await vrai(quoi, { ...options, headers })
			suivi.session = reponse.status === 401 || reponse.status === 403
			if (reponse.ok) void direLesDeux(reponse.clone())
			return reponse
		} catch (e) {
			if (e instanceof TypeError) throw new TypeError('Pas de connexion. Rien n’a été changé, réessayez.')
			throw e
		}
	}
	const sauver = async (...demande: Demande) => {
		suivi.enRoute++
		suivi.garde = suivi.fiche
		try {
			const reponse = await demander(...demande)
			suivi.echec = !reponse.ok
			suivi.ratee = reponse.ok ? null : demande
			return reponse
		} catch (e) {
			// remplacée par une plus récente : c'est elle qui compte
			if ((e as Error).name !== 'AbortError') {
				suivi.echec = true
				suivi.ratee = demande
			}
			throw e
		} finally {
			suivi.enRoute--
		}
	}
	const suivre = async (...demande: Demande) => {
		const adresse = adresseDe(demande)
		// le formulaire de la fiche ; une image envoyée depuis sa fenêtre, un geste de l'accueil : ils ne nous regardent pas
		const formulaire =
			/^(patch|post)$/i.test(demande[1]?.method ?? '') &&
			demande[1]?.body instanceof FormData &&
			Boolean(suivi.adresse) &&
			`${new URL(adresse, window.location.origin).pathname}/`.startsWith(`${suivi.adresse}/`)
		if (!formulaire) {
			const reponse = await (/\/api\//.test(adresse) ? demander(...demande) : vrai(...demande))
			return annule && demande[1]?.method && reponse.ok ? direAnnule(reponse) : reponse
		}
		suivi.part?.(contenuDe(demande))
		if (adresse.includes('autosave=true')) return sauver(...demande)
		suivi.echec = true
		const { quand, quoi } = suivi.recu
		suivi.recu = { quand: 0, quoi: [] }
		// les mots d'un autre sont arrivés pendant qu'on cliquait : on ne les met pas en ligne sans les avoir lus
		if (seSauveSeule() && quoi.length && quand > suivi.publie - COUP_D_OEIL) return arreter(demande, quoi)
		const reponse = await demander(...demande)
		if (reponse.ok) {
			toast.dismiss(NOUVELLE)
			suivi.echec = false
			suivi.ratee = null
			return annule ? direAnnule(reponse) : reponse
		}
		const refus = (await reponse
			.clone()
			.json()
			.catch(() => null)) as { errors?: { data?: { relire?: string[] } }[] } | null
		const relire = refus?.errors?.[0]?.data?.relire
		// ce qu'on vient d'écrire part au moins en brouillon
		if (seSauveSeule()) suivi.ratee = enBrouillon(demande)
		return relire ? arreter(demande, relire) : reponse
	}
	/** Pas en ligne, mais gardé en brouillon quand la fiche en a un ; et on dit quoi relire. */
	const arreter = async (demande: Demande, quoi: string[]) => {
		if (seSauveSeule()) await sauver(...enBrouillon(demande)).catch(() => null)
		window.dispatchEvent(new CustomEvent(A_RELIRE, { detail: quoi }))
		return Response.json({ errors: [] }, { status: 409 })
	}
	const direAnnule = async (reponse: Response) => {
		annule = false
		const lu = await reponse.json()
		return Response.json({ ...lu, message: 'Vos changements sont annulés. Le site n’a pas bougé.' })
	}
	window.fetch = Object.assign(suivre, vrai)
	document.addEventListener('click', confirmer, true)
	return () => {
		window.fetch = vrai
		document.removeEventListener('click', confirmer, true)
	}
}

let dit = ''
/** Quelqu'un d'autre est sur la même fiche : ses mots sont arrivés ici, ou les nôtres ont pris la place des siens. */
async function direLesDeux(reponse: Response) {
	if (!reponse.headers.get('content-type')?.includes('json')) return
	type Fiche = { ailleurs?: string[]; conflits?: string[]; marque?: string }
	const lu = (await reponse.json().catch(() => null)) as Record<string, Fiche | undefined> | null
	const { ailleurs, conflits, marque = '' } = lu?.doc ?? lu?.result ?? {}
	if (ailleurs?.length) suivi.recu = { quand: Date.now(), quoi: ailleurs }
	const cases = (noms: string[]) => `« ${noms.join(' », « ')} »`
	const mots = conflits?.length
		? `Quelqu’un d’autre écrit en ce moment dans ${cases(conflits)}. Vos mots remplacent les siens, qui sont gardés dans l’onglet Historique.`
		: ailleurs?.length
			? `Quelqu’un d’autre vient de changer ${cases(ailleurs)}. Relisez avant de mettre en ligne. Si vous y aviez écrit, vos mots sont dans l’onglet Historique.`
			: ''
	// une fois suffit : la fiche s'enregistre à chaque pause. Jusqu'à ce que l'autre récrive
	if (mots && mots + marque !== dit) toast.warning(mots, { duration: 20_000, id: 'lt-deux' })
	dit = mots && mots + marque
}

/** Refusée : la fiche a changé ailleurs, et l'écran montre encore l'ancienne. */
export function Relire() {
	const [quoi, setQuoi] = useState<string[]>([])
	const boite = useRef<HTMLDialogElement>(null)
	useEffect(() => {
		const montrer = (e: Event) => setQuoi((e as CustomEvent<string[]>).detail)
		window.addEventListener(A_RELIRE, montrer)
		return () => window.removeEventListener(A_RELIRE, montrer)
	}, [])
	useEffect(() => {
		if (quoi.length) boite.current?.showModal()
	}, [quoi])
	if (!quoi.length) return null
	return (
		<dialog ref={boite} className="lt-boite" onClose={() => setQuoi([])} aria-labelledby="lt-relire">
			<h2 id="lt-relire">Quelqu’un a changé cette fiche</h2>
			<p>
				Pendant que vous l’aviez ouverte, « {quoi.join(' », « ')} » a changé.{' '}
				{suivi.echec
					? 'Vos derniers mots ne sont pas enregistrés : copiez-les avant de relire.'
					: 'Ce que vous avez écrit est enregistré, mais pas encore en ligne. Relisez le tout, puis « Mettre en ligne ». Il manque vos mots à cet endroit ? Ils sont dans l’onglet Historique.'}
			</p>
			<footer>
				<button type="button" className="lt-bouton" onClick={() => boite.current?.close()}>
					Rester ici
				</button>
				<button
					type="button"
					className="lt-bouton lt-bouton--plein"
					onClick={() => {
						suivi.garde = suivi.fiche
						suivi.libre = true
						window.location.reload()
					}}
				>
					Relire la fiche
				</button>
			</footer>
		</dialog>
	)
}

type Navigation = { currentEntry?: { index: number } }
/** Où l'on est dans l'historique du navigateur, quand il sait le dire. */
const rang = () => (window as { navigation?: Navigation }).navigation?.currentEntry?.index

/** Partir aussitôt après avoir tapé perdait la dernière phrase : on attend qu'elle soit enregistrée, ou on demande. */
export function Depart() {
	const [depart, setDepart] = useState<{ aller: () => void; image: boolean; seule: boolean } | null>(null)
	const [essai, setEssai] = useState<'' | 'en cours' | 'raté'>('')
	const boite = useRef<HTMLDialogElement>(null)
	const frappe = useRef(0)
	/** la page dessinée, qui n'est pas toujours celle de la barre d'adresse */
	const dessinee = useRef('')
	dessinee.current = usePathname()
	const router = useRouter()

	/** Quelque chose est-il encore ici, et pas au serveur ? */
	const reste = () => frappe.current + DELAI > Date.now() || suivi.enRoute > 0 || suivi.fiche !== suivi.garde
	const attendre = async () => {
		const fin = Date.now() + PATIENCE
		while (reste() && !suivi.ratee && Date.now() < fin) await new Promise(r => setTimeout(r, 100))
		return !reste() && !suivi.ratee
	}
	const partirPourDeBon = (aller: () => void) => {
		frappe.current = 0
		suivi.ratee = null
		suivi.echec = false
		suivi.garde = suivi.fiche
		suivi.fenetre = false
		suivi.libre = true
		aller()
	}

	useEffect(() => {
		let attend = false
		let ici = rang()
		let revient = false
		const enSuspens = () =>
			suivi.fenetre || (seSauveSeule() ? reste() || suivi.ratee !== null : suivi.fiche !== suivi.garde)
		const noter = (e: Event) => {
			if ((e.target as HTMLElement).closest?.('main form')) frappe.current = Date.now()
		}
		const retenir = async (aller: () => void) => {
			if (attend) return
			const seule = seSauveSeule()
			attend = true
			const parti = seule && (await attendre())
			attend = false
			if (parti && !suivi.fenetre) partirPourDeBon(aller)
			else setDepart({ aller, image: suivi.fenetre, seule: seule && !parti })
		}
		const partir = (e: MouseEvent) => {
			const vers = (e.target as HTMLElement).closest?.<HTMLAnchorElement>('a[href]')
			if (!vers || vers.target === '_blank' || e.ctrlKey || e.metaKey || !enSuspens()) return
			// une boisson, les horaires : Payload demande déjà ; après un échec, nous disons pourquoi
			if (!seSauveSeule() && !suivi.echec) return
			e.preventDefault()
			e.stopPropagation()
			void retenir(() => {
				// pas un clic : Payload redemanderait
				if (vers.origin === window.location.origin) router.push(vers.href.slice(vers.origin.length))
				else window.location.assign(vers.href)
				suivi.libre = false
			})
		}
		// Le bouton Retour ne demande rien à personne : on remet la page où elle était, puis on demande.
		const reculer = (e: PopStateEvent) => {
			const la = rang()
			const pas = la !== undefined && ici !== undefined && la !== ici ? la - ici : -1
			if (revient) {
				revient = false
				e.stopImmediatePropagation()
				return
			}
			if (suivi.libre || !enSuspens()) {
				// la liste de Payload efface l'état de la page, et Next ne sait alors plus y revenir : l'adresse change, pas l'écran
				if (!e.state && window.location.pathname !== dessinee.current) {
					suivi.libre = true
					window.location.reload()
					return
				}
				suivi.libre = false
				ici = la
				return
			}
			e.stopImmediatePropagation()
			revient = true
			window.history.go(-pas)
			void retenir(() => window.history.go(pas))
		}
		// Échap, ou un clic à côté, refermait l'image sans rien demander ; sa croix, elle, demande
		const refermer = (e: KeyboardEvent | MouseEvent) => {
			const cible = e.target as HTMLElement
			const demande = document.querySelector('dialog[open].lt-boite, [id^="leave-without-saving"]')
			if (
				!suivi.fenetre ||
				demande ||
				(e instanceof KeyboardEvent ? e.key !== 'Escape' : !cible.closest?.('.drawer__close'))
			)
				return
			e.preventDefault()
			e.stopPropagation()
			const croix = document.querySelectorAll<HTMLElement>('.doc-drawer__header-close')
			croix[croix.length - 1]?.click()
		}
		const suivreLeRang = setInterval(() => {
			if (!revient && !attend) ici = rang()
		}, 500)
		const fermer = (e: BeforeUnloadEvent) => {
			// on vient de répondre « partir » : ni nous ni Payload ne redemandons
			if (suivi.libre) {
				e.stopImmediatePropagation()
				return
			}
			if (enSuspens()) e.preventDefault()
		}
		document.addEventListener('input', noter, true)
		// sur la fenêtre : avant Payload, qui écoute le document
		window.addEventListener('click', partir, true)
		window.addEventListener('click', refermer, true)
		window.addEventListener('keydown', refermer, true)
		window.addEventListener('popstate', reculer, true)
		window.addEventListener('beforeunload', fermer, true)
		return () => {
			clearInterval(suivreLeRang)
			document.removeEventListener('input', noter, true)
			window.removeEventListener('click', partir, true)
			window.removeEventListener('click', refermer, true)
			window.removeEventListener('keydown', refermer, true)
			window.removeEventListener('popstate', reculer, true)
			window.removeEventListener('beforeunload', fermer, true)
		}
	}, [router])
	useEffect(() => {
		if (!depart) return
		setEssai('')
		boite.current?.showModal()
	}, [depart])

	if (!depart) return null
	const reessayer = async () => {
		setEssai('en cours')
		const { ratee } = suivi
		suivi.ratee = null
		// le serveur réunit ce qu'on lui renvoie avec ce qui a changé depuis : rien n'est écrasé
		if (ratee) await window.fetch(...ratee).catch(() => null)
		if (await attendre()) {
			setDepart(null)
			partirPourDeBon(depart.aller)
		} else setEssai('raté')
	}
	return (
		<dialog ref={boite} className="lt-boite" onClose={() => setDepart(null)} aria-labelledby="lt-depart">
			<h2 id="lt-depart">
				{depart.seule ? 'Vos derniers mots ne sont pas enregistrés' : 'Vos changements ne sont pas enregistrés'}
			</h2>
			<p role="status">
				{essai === 'raté' ? 'Toujours pas. ' : ''}
				{suivi.session ? (
					<>
						Votre session s’est arrêtée.{' '}
						<a href="/admin/login" target="_blank" rel="noreferrer">
							Reconnectez-vous dans un autre onglet
						</a>
						, puis revenez ici.
					</>
				) : depart.seule ? (
					'La connexion a sans doute coupé. Si vous partez maintenant, ils sont perdus.'
				) : (
					`Si vous partez maintenant, ils sont perdus. Pour les garder, restez ici, puis « ${depart.image ? 'Garder cette image' : 'Mettre en ligne'} ».`
				)}
			</p>
			<footer>
				<button
					type="button"
					className={depart.seule ? 'lt-bouton' : 'lt-bouton lt-bouton--plein'}
					onClick={() => boite.current?.close()}
				>
					Rester ici
				</button>
				<button
					type="button"
					className="lt-bouton"
					onClick={() => {
						setDepart(null)
						partirPourDeBon(depart.aller)
					}}
				>
					Partir quand même
				</button>
				{depart.seule ? (
					<button
						type="button"
						className="lt-bouton lt-bouton--plein"
						disabled={essai === 'en cours'}
						onClick={() => void reessayer()}
					>
						{essai === 'en cours' ? 'Un instant…' : 'Réessayer, puis partir'}
					</button>
				) : null}
			</footer>
		</dialog>
	)
}
