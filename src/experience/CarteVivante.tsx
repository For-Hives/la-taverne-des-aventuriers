'use client'

import { usePathname } from 'next/navigation'
import { useEffect, useRef } from 'react'

import { calque } from './calque'
import type { Carte, Zone } from './carte'
import { ETAPES, type Etape, melanger, type NomDeLieu } from './choregraphie'

const VUE = 'taverne-carte-vue'

type Repere = { etape: Etape; y: number }

/** Relie chaque section `data-etape`, et la page entière si elle a un `data-lieu`, à l'endroit de la carte qu'elle montre. */
function relever(): Repere[] {
	const vh = window.innerHeight
	const max = document.documentElement.scrollHeight - vh
	return [...document.querySelectorAll<HTMLElement>('[data-lieu], [data-etape]')].flatMap(section => {
		const { etape, lieu } = section.dataset
		const plage = ETAPES[etape as keyof typeof ETAPES]
		if (!lieu && !plage) return []
		const haut = section.getBoundingClientRect().top + window.scrollY
		const bas = Math.min(Math.max(haut + 1, haut + section.offsetHeight - vh), max)
		const a = (part: number): Etape =>
			lieu ? { lieu: lieu as NomDeLieu, part } : { position: plage[0] + (plage[1] - plage[0]) * part }
		return [
			{ etape: a(0), y: Math.min(haut, max) },
			{ etape: a(1), y: bas },
		]
	})
}

/** Les deux repères qui encadrent la hauteur `y`, et la part du chemin de l'un à l'autre. */
function situer(reperes: Repere[], y: number): [Etape, Etape, number] {
	const i = reperes.findIndex(r => y <= r.y)
	if (i === 0) return [reperes[0].etape, reperes[0].etape, 0]
	if (i < 0) {
		const { etape } = reperes[reperes.length - 1] ?? { etape: { position: 0 } }
		return [etape, etape, 0]
	}
	const [a, b] = [reperes[i - 1], reperes[i]]
	return [a.etape, b.etape, b.y === a.y ? 1 : (y - a.y) / (b.y - a.y)]
}

function situerBloc(bloc: HTMLElement): Zone {
	const r = bloc.getBoundingClientRect()
	return { bas: r.bottom + window.scrollY, droite: r.right, gauche: r.left, haut: r.top + window.scrollY }
}
const releverZones = (selecteur: string): Zone[] =>
	// le plan du menu n'est pas posé sur la carte
	[...document.querySelectorAll<HTMLElement>(selecteur)].filter(b => !b.closest('dialog')).map(situerBloc)

/** Les moteurs qui dessinent la 3D avec le seul processeur : Chrome, Linux, puis Windows sans pilote. */
const auProcesseur = (gl: WebGL2RenderingContext) => {
	const infos = gl.getExtension('WEBGL_debug_renderer_info')
	const nom = gl.getParameter(infos ? infos.UNMASKED_RENDERER_WEBGL : gl.RENDERER)
	return /swiftshader|llvmpipe|softpipe|basic render/i.test(String(nom))
}

/**
 * La carte dessinée, derrière toutes les pages : elle reste en place d'une page à l'autre et glisse jusqu'au lieu de la
 * suivante. Décorative : textes, titres et liens sont dans le HTML et s'affichent sans l'attendre. Sans WebGL ou avec
 * « mouvement réduit », une image fixe la remplace (voir carte.css).
 */
export default function CarteVivante() {
	const canvas = useRef<HTMLCanvasElement>(null)
	const arriver = useRef<() => void>(undefined)
	const chemin = usePathname()

	// c'est le changement de page qui fait voyager la carte
	useEffect(() => arriver.current?.(), [chemin])

	useEffect(() => {
		const racine = document.documentElement
		const toile = canvas.current
		if (!toile) return
		const oublier = () => {
			delete racine.dataset.carte
		}
		if (!window.WebGL2RenderingContext || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
			racine.dataset.carte = 'fixe'
			return oublier
		}
		let annule = false
		const nettoyer: (() => void)[] = []

		const lancer = async () => {
			// Sans carte graphique, la page et l'aperçu de l'admin rameraient : l'image fixe, tout de suite, et three.js n'est
			// même pas téléchargé. Il reprend sinon ce même contexte, d'où les mêmes réglages.
			const gl = toile.getContext('webgl2', { antialias: false, failIfMajorPerformanceCaveat: true })
			if (!gl || auProcesseur(gl)) throw new Error('Pas de carte graphique')
			const { Carte } = await import('./carte')
			if (annule) return
			let figee = false
			const carte = new Carte(toile, () => {
				figee = true
				racine.dataset.carte = 'fixe'
			})
			nettoyer.push(() => carte.fermer())
			await carte.preparer()
			if (annule) return
			if (process.env.NODE_ENV !== 'production') {
				;(window as unknown as { __carte: Carte }).__carte = carte
				if (new URLSearchParams(window.location.search).has('studio')) {
					const { default: studio } = await import('@theatre/studio')
					studio.initialize()
					carte.studio = true
				}
			}

			let reperes = relever()
			const suivre = () => {
				const [a, b, part] = situer(reperes, window.scrollY)
				const la = part < 0.5 ? a : b
				carte.viser({
					bout: 'lieu' in la ? la.lieu === 'contact' : la.position > 15.2,
					depart: 'position' in a && a.position < 3 && window.scrollY < window.innerHeight * 0.35,
					lieu: 'lieu' in la,
					vue: (c, portrait) =>
						'position' in a && 'position' in b
							? c.vue({ position: a.position + (b.position - a.position) * part }, portrait)
							: melanger(c.vue(a, portrait), c.vue(b, portrait), part),
				})
			}
			const mesurer = () => {
				reperes = relever()
				// `data-vierge` : blocs posés à même le papier, où la carte ne dessine rien ; les pièces ont leur propre sol.
				carte.degager(releverZones('[data-vierge], [data-batie]'))
				carte.calmer(releverZones('[data-batie]'))
				suivre()
				carte.redimensionner()
			}
			const bouger = (e: PointerEvent) => {
				if (e.pointerType === 'mouse')
					carte.pointer((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1)
			}
			const visibilite = () => (document.hidden ? carte.pause() : figee || carte.reprendre())
			const perdu = (e: Event) => {
				e.preventDefault()
				figee = true
				carte.pause()
				racine.dataset.carte = 'fixe'
			}
			window.addEventListener('scroll', suivre, { passive: true })
			window.addEventListener('resize', mesurer)
			window.addEventListener('pointermove', bouger, { passive: true })
			document.addEventListener('visibilitychange', visibilite)
			toile.addEventListener('webglcontextlost', perdu)
			const taille = new ResizeObserver(mesurer)
			taille.observe(document.body)
			nettoyer.push(() => {
				window.removeEventListener('scroll', suivre)
				window.removeEventListener('resize', mesurer)
				window.removeEventListener('pointermove', bouger)
				document.removeEventListener('visibilitychange', visibilite)
				toile.removeEventListener('webglcontextlost', perdu)
				taille.disconnect()
			})

			mesurer()
			// L'encre ne coule qu'à la première visite de l'accueil ; ailleurs, le lieu est déjà dessiné.
			let dejaVue = window.scrollY > 60 || document.querySelector('[data-lieu]') !== null
			try {
				dejaVue ||= sessionStorage.getItem(VUE) === '1'
				sessionStorage.setItem(VUE, '1')
			} catch {}
			carte.demarrer(dejaVue)
			// sur l'accueil, la suite se charge au premier geste, ou au repos une fois la page posée ; ailleurs, on est déjà dessus
			const continuer = () => carte.suite()
			if (dejaVue) continuer()
			const { connection } = navigator as Navigator & { connection?: { saveData?: boolean } }
			const repos = connection?.saveData ? 0 : window.setTimeout(continuer, 2500)
			nettoyer.push(() => window.clearTimeout(repos))
			for (const geste of ['scroll', 'pointermove', 'pointerdown', 'keydown'])
				window.addEventListener(geste, continuer, { once: true, passive: true })
			nettoyer.push(() => {
				for (const geste of ['scroll', 'pointermove', 'pointerdown', 'keydown'])
					window.removeEventListener(geste, continuer)
			})
			calque.ouvrir = mesurer
			arriver.current = () => {
				carte.suite()
				carte.voyager()
				mesurer()
			}
			nettoyer.push(() => {
				calque.ouvrir = () => {}
				arriver.current = undefined
			})
			racine.dataset.carte = 'pret'
		}
		lancer().catch(() => {
			// Fichier manquant ou carte graphique refusée : la page reste entière, avec l'image fixe.
			if (!annule) racine.dataset.carte = 'fixe'
		})
		return () => {
			annule = true
			for (const f of nettoyer) f()
			oublier()
		}
	}, [])

	return (
		<div className="carte-vivante" aria-hidden="true">
			<canvas ref={canvas} />
		</div>
	)
}
