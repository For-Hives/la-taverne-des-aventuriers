'use client'
import { useRowLabel } from '@payloadcms/ui'
import { type RefObject, useEffect, useRef, useState } from 'react'
import { MONTRER } from '@/lib/apercu'

/** Ce qu'une ligne ou une partie fermée dit d'elle-même : on la reconnaît sans l'ouvrir. */

type Ligne = Record<string, unknown>
type Image = { sizes?: { vignette?: { url?: string | null } }; url?: string | null }

const connues = new Map<number, Promise<Image | null>>()
const image = (id: number) => {
	const deja = connues.get(id)
	if (deja) return deja
	const demande = fetch(`/api/medias/${id}?depth=0`, { credentials: 'include' })
		.then(r => (r.ok ? (r.json() as Promise<Image>) : null))
		.catch(() => null)
	connues.set(id, demande)
	return demande
}
const a = (ligne: Ligne | undefined, chemin: string): unknown =>
	chemin.split('.').reduce<unknown>((v, c) => (v && typeof v === 'object' ? (v as Ligne)[c] : undefined), ligne)
const dire = (v: unknown) => {
	if (typeof v === 'number') return String(v)
	if (typeof v !== 'string') return ''
	if (/^\d{4}-\d\d-\d\dT/.test(v))
		return new Date(v).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', timeZone: 'Europe/Paris' })
	return v.replaceAll('*', '').trim()
}

/** Une ligne qu'on vient d'ajouter n'a encore rien à dire : elle s'ouvre toute seule, prête à être remplie. */
function useOuvrirSiVide(ref: RefObject<HTMLElement | null>, vide: boolean) {
	useEffect(() => {
		if (!vide) return
		// Payload referme la nouvelle ligne un instant après l'avoir ajoutée
		let reste = 25
		const minuteur = window.setInterval(() => {
			const boite = ref.current?.closest('.collapsible')
			if (boite?.classList.contains('collapsible--collapsed')) {
				boite.querySelector<HTMLElement>('.collapsible__toggle')?.click()
				reste = 0
			}
			if (--reste <= 0) window.clearInterval(minuteur)
		}, 60)
		return () => window.clearInterval(minuteur)
	}, [])
}

function Vignette({ value }: { value: unknown }) {
	const [src, setSrc] = useState<string | null>(null)
	const id = typeof value === 'number' ? value : value && typeof value === 'object' ? Number((value as Ligne).id) : 0
	useEffect(() => {
		let parti = false
		setSrc(null)
		if (id)
			void image(id).then(i => {
				if (!parti) setSrc(i?.sizes?.vignette?.url ?? i?.url ?? null)
			})
		return () => {
			parti = true
		}
	}, [id])
	// biome-ignore lint/performance/noImgElement: l'admin montre la vignette telle qu'elle est rangée
	return src ? <img className="lt-ligne-image" src={src} alt="" /> : <span className="lt-ligne-image" />
}

export function Ligne({
	image: champImage,
	quoi,
	suite = [],
	titre = [],
}: {
	image?: string
	quoi: string
	suite?: string[]
	titre?: string[]
}) {
	const { data, rowNumber } = useRowLabel<Ligne>()
	const nom = titre.map(c => dire(a(data, c))).find(Boolean)
	const reste = suite.map(c => dire(a(data, c))).filter(Boolean)
	const ref = useRef<HTMLSpanElement>(null)
	useOuvrirSiVide(ref, !nom && !reste.length)
	return (
		<span className="lt-ligne" ref={ref}>
			{champImage ? <Vignette value={a(data, champImage)} /> : null}
			<b>{nom || `${quoi} ${(rowNumber ?? 0) + 1}`}</b>
			{reste.length ? <span>{reste.join(' · ')}</span> : null}
		</span>
	)
}

/** Le titre d'une partie de page. L'ouvrir ou y écrire amène l'aperçu au même endroit. */
export function Partie({ aide, titre }: { aide?: string; titre: string }) {
	const ref = useRef<HTMLSpanElement>(null)
	useEffect(() => {
		const boite = ref.current?.closest('.collapsible')
		if (!boite) return
		const montrer = () =>
			document
				.querySelector<HTMLIFrameElement>('#live-preview-iframe')
				?.contentWindow?.postMessage({ partie: titre, type: MONTRER }, window.location.origin)
		boite.addEventListener('focusin', montrer)
		boite.addEventListener('click', montrer)
		return () => {
			boite.removeEventListener('focusin', montrer)
			boite.removeEventListener('click', montrer)
		}
	}, [titre])
	return (
		<span className="lt-partie" ref={ref}>
			<b>{titre}</b>
			{aide ? <span>{aide}</span> : null}
		</span>
	)
}
