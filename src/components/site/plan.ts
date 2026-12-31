/**
 * La pièce secrète. Comme sur un plan, la plume trace les murs d'une salle autour du texte, en partant de la porte où
 * arrivent les pas ; puis les murs prennent un peu de hauteur, vus du sud, et portent leur ombre au sol. Les cellules
 * d'une même pièce partagent leurs murs, quelle que soit leur disposition.
 */

const ENCRE = 'rgb(62 38 26)'
/** Au bout de ce temps, en s, plus rien ne bouge. */
export const FIN = 2.4

type Cadre = { h: number; l: number; x: number; y: number }
type Point = [number, number]
type Mur = {
	/** ses bouts, et son bord haut ou gauche */
	a: number
	b: number
	en: number
	/** vrai : horizontal */
	couche: boolean
	piece: number
	debut: number
	duree: number
	/** D'où part la plume : un bout, l'autre, la porte, ou les deux bouts vers le milieu. */
	sens: 'debut' | 'fin' | 'porte' | 'bouts'
	porte?: number
}

const borne = (v: number) => Math.min(1, Math.max(0, v))
const doux = (v: number) => borne(v) ** 2 * (3 - 2 * borne(v))
const hasard = (n: number) => {
	const s = Math.sin(n * 127.1 + 11.7) * 43758.5453
	return s - Math.floor(s)
}
/** Bruit continu à une dimension, entre -1 et 1. */
const onde = (t: number, graine: number) => {
	const i = Math.floor(t)
	const f = t - i
	const [g, d] = [hasard(i + graine * 57), hasard(i + 1 + graine * 57)]
	return (g + (d - g) * f * f * (3 - 2 * f)) * 2 - 1
}

/** Trait de plume : tremblé, d'épaisseur inégale. Il dépend de sa place, pas de son avancée : tracer ne le fait pas bouger. */
function plume(ctx: CanvasRenderingContext2D, [x1, y1]: Point, [x2, y2]: Point, largeur: number, graine: number) {
	const long = Math.hypot(x2 - x1, y2 - y1)
	if (long < 0.5) return
	const [dx, dy] = [(x2 - x1) / long, (y2 - y1) / long]
	const base = x1 * dx + y1 * dy
	const n = Math.max(1, Math.ceil(long / 6))
	const retour: Point[] = []
	ctx.beginPath()
	for (let i = 0; i <= n; i++) {
		const s = (long * i) / n
		const ecart = onde((base + s) / 31, graine) * 0.9 + onde((base + s) / 9, graine + 3) * 0.35
		const demi = (largeur * (0.78 + 0.42 * onde((base + s) / 17, graine + 5))) / 2
		const [x, y] = [x1 + dx * s - dy * ecart, y1 + dy * s + dx * ecart]
		ctx.lineTo(x - dy * demi, y + dx * demi)
		retour.push([x + dy * demi, y - dx * demi])
	}
	for (const [x, y] of retour.reverse()) ctx.lineTo(x, y)
	ctx.fill()
}

let papier: HTMLImageElement | undefined
/** Le grain du sol, chargé une seule fois pour toutes les pièces de la page. */
const sol = (pret: () => void) => {
	if (!papier) {
		papier = new Image()
		papier.src = '/assets/v2/papier.webp'
	}
	if (!papier.complete) papier.addEventListener('load', pret, { once: true })
	return papier
}

export function plan(hote: HTMLElement, cellules: HTMLElement[]) {
	const canvas = document.createElement('canvas')
	canvas.className = 'piece-plan'
	hote.prepend(canvas)
	const ctx = canvas.getContext('2d')
	const { angles, entree: cote = 'nord' } = hote.dataset
	const ronds = angles === 'ronds'
	/** son texte se lit déjà : le sol est là tout de suite, seuls les murs se tracent */
	const lue = hote.dataset.prete !== undefined
	const marge = { bas: 76, cote: 90, haut: 104 }
	const cadre = { d: 1, droite: 0, gauche: 0, h: 0, l: 0 }
	let pieces: Cadre[] = []
	/** Les cellules côte à côte s'éclairent ensemble, d'une seule nappe de lumière. */
	let rangs: { cadre: Cadre; meneur: number; source: Point }[] = []
	let murs: Mur[] = []
	let coins: { debut: number; piece: number; x: number; y: number }[] = []
	let entree: { couche: boolean; x: number; y: number } | null = null
	let ages: number[] = []
	/** longueur des pas au-dessus de la porte du nord */
	let allee = marge.haut
	let [epais, haut, porte, petit] = [16, 27, 52, false]

	const batir = () => {
		const r = hote.getBoundingClientRect()
		cadre.l = r.width
		cadre.h = r.height
		cadre.gauche = Math.min(marge.cote, Math.max(0, r.left))
		cadre.droite = Math.min(marge.cote, Math.max(0, document.documentElement.clientWidth - r.right))
		const [l, h] = [cadre.l + cadre.gauche + cadre.droite, cadre.h + marge.haut + marge.bas]
		// Très haute, elle perd en définition avant que la mémoire d'un téléphone ne manque.
		cadre.d = Math.min(2, window.devicePixelRatio, Math.sqrt(6.5e6 / (l * h)))
		canvas.width = Math.round(l * cadre.d)
		canvas.height = Math.round(h * cadre.d)
		canvas.style.cssText = `left:${-cadre.gauche}px;top:${-marge.haut}px;width:${l}px;height:${h}px`

		pieces = cellules.map(c => {
			const q = c.getBoundingClientRect()
			return { h: q.height, l: q.width, x: q.left - r.left, y: q.top - r.top }
		})
		petit = cadre.l < 700
		;[epais, haut, porte] = petit ? [10, 15, 38] : [16, 27, 52]
		// Un titre ou des dates posés juste au-dessus : la porte s'en écarte, ou les pas s'arrêtent avant.
		// Il est parfois dans la section d'avant : on prend le plus bas de ceux qui la précèdent de près.
		const dessusDe = [...document.querySelectorAll('main :is(.titre-bande, [data-vierge])')]
			.filter(t => !hote.contains(t))
			.map(t => t.getBoundingClientRect())
			.filter(t => t.height && t.bottom <= r.top + 4 && t.bottom > r.top - marge.haut)
			.reduce<DOMRect | null>((bas, t) => (bas && bas.bottom > t.bottom ? bas : t), null)
		let part = Number(hote.dataset.porte ?? 0.5)
		allee = marge.haut
		if (dessusDe && cote === 'nord') {
			const [g, d] = [dessusDe.left - r.left - porte, dessusDe.right - r.left + porte]
			const l1 = pieces[0].l
			if (l1 * part > g && l1 * part < d) {
				if (d < l1 - porte * 1.5) part = (d + porte / 2) / l1
				else allee = Math.max(0, Math.min(marge.haut, r.top - dessusDe.bottom - 6))
			}
		}
		const T = epais
		const proche = (a: number, b: number) => Math.abs(a - b) < 6
		// La porte de l'est donne dehors : dans une rangée de salles, c'est la dernière qui la porte.
		const seuil =
			cote === 'est' ? pieces.reduce((m, p, i) => (proche(p.y, pieces[0].y) && p.x > pieces[m].x ? i : m), 0) : 0
		const dessus = (a1: number, a2: number, b1: number, b2: number) => Math.min(a2, b2) - Math.max(a1, b1) > 10
		murs = []
		coins = []

		for (const [i, p] of pieces.entries()) {
			const [x1, x2, y1, y2] = [p.x, p.x + p.l, p.y, p.y + p.h]
			for (const [bord, couche, a, b, ligne] of [
				['nord', true, x1, x2, y1],
				['ouest', false, y1, y2, x1],
				['est', false, y1, y2, x2],
				['sud', true, x1, x2, y2],
			] as const) {
				const avant = bord === 'nord' || bord === 'ouest'
				const voisines = pieces.flatMap((v, j) => {
					if (j === i) return []
					const autre = couche ? (avant ? v.y + v.h : v.y) : avant ? v.x + v.l : v.x
					const [va, vb] = couche ? [v.x, v.x + v.l] : [v.y, v.y + v.h]
					return proche(autre, ligne) && dessus(a, b, va, vb) ? [{ j, long: vb - va }] : []
				})
				// Un mur mitoyen n'est tracé qu'une fois : par la plus petite des deux cellules, ou par la première.
				if (voisines.some(v => v.long < b - a - 6 || (proche(v.long, b - a) && v.j < i))) continue
				const mitoyen = voisines.length > 0
				const ouvert = i === seuil && bord === cote
				const debut = ouvert ? 0 : mitoyen ? 0.25 : cote === 'est' ? 0.25 : bord === 'nord' ? 0.05 : couche ? 0.6 : 0.28
				const passage = ouvert
					? couche
						? a + p.l * part
						: a + p.h / 2
					: mitoyen
						? a + (b - a) * (couche ? 0.72 : 0.62)
						: undefined
				if (ouvert) entree = couche ? { couche, x: passage ?? 0, y: ligne } : { couche, x: ligne, y: passage ?? 0 }
				murs.push({
					a,
					b,
					couche,
					debut,
					duree: 0.62,
					en: mitoyen ? ligne - T / 2 : avant ? ligne - T : couche ? ligne + haut : ligne,
					piece: i,
					porte: passage,
					sens: ouvert ? 'porte' : couche && !avant ? 'bouts' : cote === 'est' && bord === 'nord' ? 'fin' : 'debut',
				})
			}
		}
		// Une tour à chaque angle du bâtiment, aucune à l'intérieur : le regard reste au texte.
		const [gauche, droite] = [Math.min(...pieces.map(p => p.x)), Math.max(...pieces.map(p => p.x + p.l))]
		const [nord, sud] = [Math.min(...pieces.map(p => p.y)), Math.max(...pieces.map(p => p.y + p.h))]
		for (const [x, y, sens] of [
			[gauche, nord, -1],
			[droite, nord, -1],
			[gauche, sud, 1],
			[droite, sud, 1],
		]) {
			const piece = pieces.findIndex(
				p => (proche(p.x, x) || proche(p.x + p.l, x)) && proche(sens < 0 ? p.y : p.y + p.h, y)
			)
			coins.push({
				debut: sens < 0 ? 0.35 : 0.8,
				piece: Math.max(0, piece),
				x: x + (x === gauche ? -T / 2 : T / 2),
				y: sens < 0 ? y - T / 2 : y + haut + T / 2,
			})
		}
		// Du nord au sud ; un mur qui descend passe sous celui où il s'arrête.
		murs.sort((m, o) => (m.couche ? m.en : m.b - T) - (o.couche ? o.en : o.b - T))

		rangs = []
		for (const [i, p] of pieces.entries()) {
			const rang = rangs.find(q => proche(q.cadre.y, p.y))
			if (rang) {
				const c = rang.cadre
				const [d, b] = [Math.max(c.x + c.l, p.x + p.l), Math.max(c.y + c.h, p.y + p.h)]
				c.x = Math.min(c.x, p.x)
				c.l = d - c.x
				c.h = b - c.y
				continue
			}
			const passage = murs.find(
				m => m.couche && m.porte !== undefined && proche(m.en + T / 2, p.y) && m.porte > p.x && m.porte < p.x + p.l
			)
			rangs.push({
				cadre: { ...p },
				meneur: i,
				source:
					i === 0 && entree ? [entree.x, entree.y] : passage ? [passage.porte as number, p.y] : [p.x + p.l / 2, p.y],
			})
		}
	}

	/** Parties déjà tracées d'un mur, porte déduite. */
	const traces = (m: Mur): Point[] => {
		const p = doux((ages[m.piece] - m.debut) / m.duree)
		if (p <= 0) return []
		const long = m.b - m.a
		const c = m.porte ?? 0
		const parts: Point[] = {
			bouts: [[m.a, m.a + (long * p) / 2] as Point, [m.b - (long * p) / 2, m.b] as Point],
			debut: [[m.a, m.a + long * p] as Point],
			fin: [[m.b - long * p, m.b] as Point],
			porte: [[c - (c - m.a) * p, c + (m.b - c) * p] as Point],
		}[m.sens]
		if (m.porte === undefined) return parts
		const [g, d] = [c - porte / 2, c + porte / 2]
		return parts.flatMap(([a, b]) =>
			[[a, Math.min(b, g)] as Point, [Math.max(a, d), b] as Point].filter(([s, e]) => e - s > 1)
		)
	}
	const levee = (piece: number, retard = 0) => doux((ages[piece] - 0.95 - retard) / 0.8)

	const eclairer = (c: CanvasRenderingContext2D, image: HTMLImageElement) => {
		const T = epais
		for (const { cadre: p, meneur, source } of rangs) {
			const jour = lue ? 1 : borne(ages[meneur] / 0.85)
			if (!jour) continue
			c.save()
			c.beginPath()
			c.rect(p.x - T / 2, p.y - T / 2, p.l + T, p.h + T / 2 + haut)
			c.clip()
			c.fillStyle = '#faf0db'
			c.fillRect(p.x - T, p.y - T, p.l + T * 2, p.h + T * 2 + haut)
			if (image.naturalWidth) {
				// Le grain garde sa taille : une feuille sur deux est retournée, sans couture.
				const large = cadre.l + T * 2
				const pas = Math.round(large * (petit ? 1.5 : 0.74))
				for (let k = Math.floor(p.y / pas); k * pas < p.y + p.h + T + haut; k++) {
					c.save()
					c.translate(-T, k * pas + (k % 2 ? pas : 0))
					c.scale(1, k % 2 ? -1 : 1)
					c.drawImage(image, 0, 0, large, pas)
					c.restore()
				}
			}
			if (jour < 1) {
				// La lumière entre par la porte et gagne la pièce : c'est ce sol clair qui porte le texte.
				const [x, y] = source
				const flou = 190
				const loin = Math.max(...[p.x, p.x + p.l].flatMap(u => [p.y, p.y + p.h].map(v => Math.hypot(u - x, v - y))))
				const r = (loin + flou) * (1 - (1 - jour) ** 1.7)
				const ombre = c.createRadialGradient(x, y, Math.max(0, r - flou), x, y, r)
				ombre.addColorStop(0, 'rgb(0 0 0 / 0)')
				ombre.addColorStop(1, '#000')
				c.globalCompositeOperation = 'destination-out'
				c.fillStyle = ombre
				c.fillRect(p.x - T, p.y - T, p.l + T * 2, p.h + T * 2 + haut)
			}
			c.restore()
		}
	}

	const marcher = (c: CanvasRenderingContext2D) => {
		if (!entree) return
		const long = (entree.couche ? allee : cadre.droite) - 6
		// Les derniers pas passent le seuil, sans jamais marcher sur le texte.
		const n = Math.floor((long + (petit ? 8 : 20)) / 15)
		c.fillStyle = ENCRE
		for (let i = 0; i < n; i++) {
			const force = borne((ages[0] + 0.25 - i * 0.07) / 0.15)
			if (force <= 0) continue
			const s = long - i * 15
			const ecart = (i % 2 ? 5.5 : -5.5) + Math.sin(s / 40) * 7
			c.save()
			if (entree.couche) c.translate(entree.x + ecart, entree.y - s)
			else {
				c.translate(entree.x + s, entree.y + ecart)
				c.rotate(Math.PI / 2)
			}
			c.globalAlpha = force * (0.45 + (0.5 * i) / n)
			c.beginPath()
			c.ellipse(0, 2, 3.4, 5.4, 0, 0, 7)
			c.ellipse(0, -7, 2.5, 2.8, 0, 0, 7)
			c.fill()
			c.restore()
		}
	}

	const maconner = (c: CanvasRenderingContext2D, m: Mur, rang: number, parts: Point[]) => {
		const T = epais
		const h = haut * levee(m.piece)
		for (const [s, f] of parts) {
			const [x, y, l, v] = m.couche ? [s, m.en, f - s, T] : [m.en, s, T, f - s]
			// Un mur qui descend ne montre sa face sud qu'au bord d'une porte : ailleurs, il rejoint un autre mur.
			const face = m.couche || (m.porte !== undefined && Math.abs(f - m.porte + porte / 2) < 1)
			if (h > 0.5 && face) {
				// La face sud, dans l'ombre, hachée.
				c.fillStyle = '#cba976'
				c.fillRect(x, y + v - h, l, h)
				c.fillStyle = ENCRE
				c.globalAlpha = 0.7
				for (let q = Math.ceil(x / 6); q * 6 < x + l; q++) {
					const g = hasard(q + rang * 91)
					plume(c, [q * 6 + g * 3, y + v - h], [q * 6 + g * 3 - 1, y + v - h * (g * 0.6)], 1, q)
				}
				c.globalAlpha = 1
				plume(c, [x, y + v], [x + l, y + v], 1.8, rang + 40)
			}
			c.fillStyle = '#f1e0b9'
			// sans face, il descend jusqu'au mur suivant
			const pied = face ? v : v + h
			c.fillRect(x, y - h, l, pied)
			c.fillStyle = ENCRE
			if (m.couche) {
				plume(c, [x, y - h], [x + l, y - h], 1.8, rang)
				plume(c, [x, y - h + v], [x + l, y - h + v], 1.4, rang + 20)
			} else {
				plume(c, [x, y - h], [x, y - h + pied], 1.5, rang)
				plume(c, [x + l, y - h], [x + l, y - h + pied], 1.8, rang + 20)
			}
			// Deux rangs de pierres irrégulières, à l'encre pâle : on les devine, elles ne disputent rien au texte.
			c.globalAlpha = 0.5
			const place = (u: number, w: number): Point => (m.couche ? [u, y - h + w] : [x + w, u - h])
			const pierre = T * 1.7
			for (let q = Math.floor(s / pierre) - 1; q * pierre < f; q++)
				for (const r of [0, 1]) {
					const u = (q + r * 0.5 + hasard(q * 3 + r + rang * 17) * 0.38) * pierre
					const suivant = (q + 1 + r * 0.5 + hasard(q * 3 + 3 + r + rang * 17) * 0.38) * pierre
					const milieu = T * (0.46 + hasard(q + rang * 5) * 0.1)
					if (u > s + 2 && u < f - 2)
						plume(c, place(u, r ? milieu : T * 0.06), place(u + 1.2, r ? T * 0.95 : milieu), 1, q + r)
					if (r) continue
					const [g, d] = [Math.max(s, u), Math.min(f, suivant)]
					if (d - g > 2) plume(c, place(g, milieu), place(d, milieu), 0.9, rang + 13)
					if (hasard(q * 11 + rang) < 0.1 && u > s && suivant < f)
						for (let k = u + 3; k < suivant - 2; k += 3)
							plume(c, place(k, T * 0.12), place(k - 1.5, milieu * 0.9), 0.8, k)
				}
			c.globalAlpha = 1
			if (m.porte !== undefined)
				for (const [u, bord] of [
					[s, m.porte + porte / 2],
					[f, m.porte - porte / 2],
				])
					if (Math.abs(u - bord) < 1) {
						if (m.couche) plume(c, [u, y - h], [u, y + v], 2.2, rang + 7)
						else {
							plume(c, [x, u - h], [x + l, u - h], 2.2, rang + 7)
							if (u === f) for (const q of [x, x + l]) plume(c, [q, u - h], [q, u], 1.5, rang + 9)
						}
					}
		}
		// Deux battants ouverts, assez courts pour rester dans la marge du texte, et l'arc qu'ils décrivent.
		const ouvre = m.porte === undefined ? 0 : doux((ages[m.piece] - m.debut - 0.35) / 0.6)
		if (!ouvre || m.porte === undefined) return
		const long = porte * 0.43
		c.globalAlpha = ouvre
		c.strokeStyle = 'rgb(62 38 26 / 0.4)'
		c.lineWidth = 1
		for (const cote of [-1, 1]) {
			const angle = ouvre * 1.2
			const [gx, gy] = m.couche ? [m.porte + (cote * porte) / 2, m.en + T] : [m.en, m.porte + (cote * porte) / 2]
			const [le, travers] = [-cote * Math.cos(angle) * long, Math.sin(angle) * long]
			c.fillStyle = ENCRE
			plume(c, [gx, gy], m.couche ? [gx + le, gy + travers] : [gx - travers, gy + le], 2.8, rang + 60 + cote)
			c.setLineDash([2, 3.5])
			c.beginPath()
			for (let q = 0; q <= 8; q++) {
				const v = (angle * q) / 8
				const [e, d] = [-cote * Math.cos(v) * long, Math.sin(v) * long]
				c.lineTo(...((m.couche ? [gx + e, gy + d] : [gx - d, gy + e]) as Point))
			}
			c.stroke()
			c.setLineDash([])
		}
		c.globalAlpha = 1
	}

	/** Aux angles du bâtiment : des tours rondes ou des contreforts carrés. */
	const dresser = (c: CanvasRenderingContext2D, { debut, piece, x, y }: (typeof coins)[number], i: number) => {
		const nait = doux((ages[piece] - debut) / 0.35)
		if (!nait) return
		const h = haut * 1.35 * levee(piece, 0.12)
		const r = epais * (ronds ? 1.1 : 0.88)
		const forme = (dy: number) => {
			c.beginPath()
			if (ronds)
				for (let q = 0; q < 24; q++) {
					const k = r * (1 + onde(q / 2, i + 9) * 0.05)
					c.lineTo(x + Math.cos((q / 24) * Math.PI * 2) * k, y + dy + Math.sin((q / 24) * Math.PI * 2) * k)
				}
			else
				for (const [sx, sy] of [
					[-1, -1],
					[1, -1],
					[1, 1],
					[-1, 1],
				])
					c.lineTo(x + sx * r + hasard(i * 5 + sx) * 1.2, y + dy + sy * r + hasard(i * 7 + sy) * 1.2)
			c.closePath()
		}
		c.globalAlpha = nait
		c.fillStyle = 'rgb(110 66 26 / 0.14)'
		c.beginPath()
		c.ellipse(x + h * 0.45, y + h * 0.25, r * 1.2, r * 1.1, 0, 0, 7)
		c.fill()
		c.strokeStyle = ENCRE
		c.lineWidth = 1.7
		c.fillStyle = '#cba976'
		forme(0)
		c.fill()
		c.stroke()
		c.fillRect(x - r, y - h, r * 2, h)
		c.fillStyle = ENCRE
		if (h > 1) {
			plume(c, [x - r, y - h], [x - r, y], 1.7, i)
			plume(c, [x + r, y - h], [x + r, y], 1.9, i + 3)
			for (let q = -r + 3; q < r - 1; q += 3.8) {
				const bas = ronds ? Math.sqrt(Math.max(0, r * r - q * q)) : r
				plume(c, [x + q, y - h + bas], [x + q, y + bas - (q < 0 ? h * 0.5 : 0)], 1, q + i)
			}
		}
		c.fillStyle = '#f5e7c4'
		forme(-h)
		c.fill()
		c.stroke()
		c.lineWidth = 1
		c.save()
		c.translate(x, y - h)
		c.scale(0.55, 0.55)
		c.translate(-x, -y)
		forme(0)
		c.restore()
		c.stroke()
		c.globalAlpha = 1
	}

	/** `a` : secondes écoulées depuis l'entrée de chaque cellule. */
	const dessiner = (a: number[]) => {
		// Les murs suivent la lecture de près, sans la faire attendre.
		ages = a.map(v => v * 1.25)
		if (!ctx) return
		ctx.setTransform(1, 0, 0, 1, 0, 0)
		ctx.globalAlpha = 1
		ctx.clearRect(0, 0, canvas.width, canvas.height)
		ctx.setTransform(cadre.d, 0, 0, cadre.d, cadre.gauche * cadre.d, marge.haut * cadre.d)
		eclairer(ctx, image)
		const bouts = murs.map(m => ({ m, parts: traces(m) }))
		// L'ombre des murs levés, au sud-est.
		ctx.fillStyle = 'rgb(110 66 26 / 0.038)'
		for (const { m, parts } of bouts) {
			const e = levee(m.piece)
			if (!e) continue
			for (const [s, f] of parts)
				for (const o of [0.4, 0.6, 0.8, 1, 1.2, 1.4, 1.6, 1.8]) {
					const k = 11 * e * o
					if (m.couche) ctx.fillRect(s + k * 0.6, m.en, f - s, epais + k)
					else ctx.fillRect(m.en, s + k * 0.6, epais + k, f - s)
				}
		}
		marcher(ctx)
		for (const [rang, { m, parts }] of bouts.entries()) maconner(ctx, m, rang, parts)
		for (const [i, coin] of coins.entries()) dresser(ctx, coin, i)
	}
	const redessiner = () => dessiner(ages.length ? ages.map(v => v / 1.25) : pieces.map(() => -1))
	const image = sol(redessiner)
	const mesurer = () => {
		batir()
		redessiner()
	}
	mesurer()
	/** Le passage de chaque porte, battants et pas compris : rien ne doit s'y trouver. */
	const passages = () =>
		murs.flatMap(m => {
			if (m.porte === undefined) return []
			const [demi, long] = [porte / 2 + 12, porte * 0.5]
			return m.couche
				? {
						b: m.en + epais + long + 12,
						d: m.porte + demi,
						g: m.porte - demi,
						h: m.en - haut - (entree?.y === m.en + epais ? allee : 0),
					}
				: { b: m.porte + demi, d: m.en + epais + 14, g: m.en - long, h: m.porte - demi - haut }
		})
	return {
		canvas,
		dessiner,
		fermer: () => canvas.remove(),
		mesurer,
		piece: () => ({ murs: { epais, haut }, portes: passages(), salles: pieces }),
	}
}
