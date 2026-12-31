/**
 * Le relief du titre à la cire : pour chaque point, quand la cire l'atteint, à quelle distance il est du bord, et son
 * épaisseur. Rien que du calcul, fait dans un worker (coulee.worker.ts) : la page ne s'arrête pas pour lui.
 */

/** temps passé sur chaque lettre, en s */
const LETTRE = 0.082

/** Case d'une lettre, en px depuis le coin de la toile. `trait` : son numéro, à partir de 1. */
export type Case = { b: number; d: number; g: number; h: number; rang: number; rouge: boolean; trait: number }

/** Le titre relevé dans la page, prêt pour le calcul. */
export type Titre = {
	/** ligne de base, sous le haut d'une case */
	base: number
	cases: Case[]
	/** points de la toile par px */
	d: number
	em: number
	h: number
	l: number
	/** la transparence de chaque trait, dans son propre cadre de la toile */
	traits: { alpha: Uint8Array; h: number; l: number; x: number; y: number }[]
}

/** r = arrivée de la cire (s), g = distance au bord (points, positive dedans), b = lettre rouge, a = épaisseur */
export type Relief = { donnees: Float32Array; duree: number; h: number; l: number }

/** Distance euclidienne au bord, en une passe par ligne puis par colonne (Felzenszwalb et Huttenlocher). */
function distances(dedans: Uint8Array, l: number, h: number, cible: 0 | 1) {
	const loin = 1e9
	const d = new Float32Array(l * h)
	for (let i = 0; i < d.length; i++) d[i] = dedans[i] === cible ? 0 : loin
	const n = Math.max(l, h)
	const [f, v, z] = [new Float32Array(n), new Int32Array(n), new Float32Array(n + 1)]
	const passe = (debut: number, pas: number, long: number) => {
		for (let q = 0; q < long; q++) f[q] = d[debut + q * pas]
		let k = 0
		v[0] = 0
		z[0] = -loin
		z[1] = loin
		for (let q = 1; q < long; q++) {
			let s = (f[q] + q * q - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k])
			while (s <= z[k]) {
				k--
				s = (f[q] + q * q - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k])
			}
			k++
			v[k] = q
			z[k] = s
			z[k + 1] = loin
		}
		k = 0
		for (let q = 0; q < long; q++) {
			while (z[k + 1] < q) k++
			d[debut + q * pas] = (q - v[k]) ** 2 + f[v[k]]
		}
	}
	for (let x = 0; x < l; x++) passe(x, l, h)
	for (let y = 0; y < h; y++) passe(y * l, 1, l)
	for (let i = 0; i < d.length; i++) d[i] = Math.sqrt(d[i])
	return d
}

/** Flou de boîte, trois fois : assez doux pour un bombé. */
function flouter(source: Float32Array, l: number, h: number, rayon: number) {
	let a = source
	let b = new Float32Array(a.length)
	const passe = (de: Float32Array, vers: Float32Array, lignes: number, long: number, saut: number, pas: number) => {
		const largeur = rayon * 2 + 1
		for (let j = 0; j < lignes; j++) {
			let somme = 0
			const o = j * saut
			for (let i = -rayon; i <= rayon; i++) somme += de[o + Math.min(long - 1, Math.max(0, i)) * pas]
			for (let i = 0; i < long; i++) {
				vers[o + i * pas] = somme / largeur
				somme += de[o + Math.min(long - 1, i + rayon + 1) * pas] - de[o + Math.max(0, i - rayon) * pas]
			}
		}
	}
	for (let tour = 0; tour < 3; tour++) {
		passe(a, b, h, l, l, 1)
		const c = tour ? a : new Float32Array(a.length)
		passe(b, c, l, h, 1, l)
		a = c
		if (!tour) b = new Float32Array(a.length)
	}
	return a
}

/** Date l'arrivée de la cire en chaque point du titre, et lui ajoute quelques gouttes. */
export function mouler({ base, cases, d, em, h, l, traits }: Titre): Relief {
	/** numéro du trait à qui est chaque point, à partir de 1 */
	const plein = new Uint8Array(l * h)
	const encre = new Uint8Array(l * h)
	for (const [n, t] of traits.entries())
		for (let y = 0; y < t.h; y++)
			for (let x = 0; x < t.l; x++) {
				const a = t.alpha[y * t.l + x]
				if (!a) continue
				const i = (y + t.y) * l + x + t.x
				if (a > encre[i]) encre[i] = a
				if (a > 127 && !plein[i]) plein[i] = n + 1
			}

	const arrivee = new Float32Array(l * h).fill(1e3)
	const rouges = new Uint8Array(l * h)
	const file = new Int32Array(l * h * 2)
	const versX = (x: number) => Math.round(x * d)
	const versY = (y: number) => Math.round(y * d)
	const vitesse = em * d * 5.6
	/** La cire court dans le trait : chaque point est daté par le chemin parcouru depuis le départ de sa lettre. */
	const couler = (depart: number, quand: number, rouge: number, g: number, dr: number) => {
		let [lu, ecrit] = [0, 0]
		file[ecrit++] = depart
		arrivee[depart] = quand
		rouges[depart] = rouge
		while (lu < ecrit) {
			const i = file[lu++]
			const x = i % l
			const suite = arrivee[i] + 1 / vitesse
			for (const [j, ok] of [
				[i + 1, x + 1 < Math.min(l, dr)],
				[i - 1, x > Math.max(0, g)],
				[i + l, i + l < arrivee.length],
				[i - l, i >= l],
			] as const) {
				if (!ok || plein[j] !== plein[depart] || arrivee[j] < 1e3) continue
				arrivee[j] = suite
				rouges[j] = rouge
				if (ecrit < file.length) file[ecrit++] = j
			}
		}
	}
	let derniere = 0
	const large = Math.round(em * d * 0.16)
	for (const [k, q] of cases.entries()) {
		const suivante = cases[k + 1]
		const g = versX(q.g)
		// les boucles d'une lettre débordent de sa case : au bord du trait, elles sont toutes à elle
		const debut = cases[k - 1]?.trait === q.trait ? g - 2 : 0
		const bout = suivante?.trait === q.trait ? versX(suivante.g) + 1 : l
		for (let x = Math.max(0, debut); x < Math.min(l, bout); x++)
			for (let y = Math.max(0, versY(q.h - em * 0.2)); y < Math.min(h, versY(q.b + em * 0.2)); y++) {
				const i = y * l + x
				if (plein[i] !== q.trait || arrivee[i] < 1e3) continue
				couler(i, q.rang * LETTRE + (Math.max(0, x - g) / vitesse) * 0.6, q.rouge ? 1 : 0, debut - large, bout)
			}
		derniere = q.rang * LETTRE
	}

	// Trois coulures sous la dernière ligne et quelques gouttes tombées de la cuillère.
	const hasard = (n: number) => {
		const s = Math.sin(n * 91.7 + 4.1) * 43758.5453
		return s - Math.floor(s)
	}
	const rond = (x: number, y: number, r: number, quand: number, rouge: number) => {
		for (let v = Math.floor(-r); v <= r; v++)
			for (let u = Math.floor(-r); u <= r; u++) {
				const [a, b] = [Math.round(x + u), Math.round(y + v)]
				if (u * u + v * v > r * r || a < 1 || b < 1 || a >= l - 1 || b >= h - 1) continue
				const i = b * l + a
				if (!plein[i]) {
					plein[i] = 1
					arrivee[i] = quand + ((v + r) / (r * 2)) * 0.05
					rouges[i] = rouge
				}
			}
	}
	const basDeLigne = Math.max(...cases.map(q => q.b))
	const enBas = cases.filter(q => Math.abs(q.b - basDeLigne) < 2)
	const E = em * d
	for (const part of [0.16, 0.55, 0.86]) {
		const q = enBas[Math.floor(enBas.length * part)]
		if (!q) continue
		// sous le point le plus bas et le plus épais de la lettre
		let [bx, by, epaisseur] = [0, 0, 0]
		for (let x = versX(q.g); x < versX(q.d); x++)
			for (let y = Math.min(h - 2, versY(q.h + base + em * 0.03)); y > versY(q.h + em * 0.5); y--) {
				if (!plein[y * l + x]) continue
				let e = 0
				while (e < E * 0.2 && plein[(y - e) * l + x]) e++
				if (e > epaisseur + 1) [bx, by, epaisseur] = [x, y, e]
				break
			}
		if (epaisseur < E * 0.05) continue
		const long = E * (0.09 + hasard(part * 10) * 0.1)
		const depart = arrivee[by * l + bx] + 0.25
		const teinte = rouges[by * l + bx]
		for (let y = -E * 0.02; y < long; y += 1) {
			const s = Math.max(0, y) / long
			rond(bx, by + y, E * (0.019 - 0.005 * Math.sin(s * Math.PI)), depart + s ** 0.6 * 1.1, teinte)
		}
		rond(bx, by + long, E * 0.027, depart + 1.1, teinte)
		derniere = Math.max(derniere, depart + 1.1)
	}
	for (let k = 0; k < 9; k++) {
		const q = cases[Math.floor(hasard(k + 30) * cases.length)]
		const x = versX(q.g + (q.d - q.g) * hasard(k + 60))
		const y = versY(
			q.h + base + em * (hasard(k + 90) < 0.5 ? 0.1 + hasard(k + 7) * 0.12 : -0.78 - hasard(k + 8) * 0.12)
		)
		const r = E * (0.008 + hasard(k + 120) ** 2 * 0.02)
		let libre = true
		for (let v = -r * 2.4; v <= r * 2.4 && libre; v += 2)
			for (let u = -r * 2.4; u <= r * 2.4 && libre; u += 2)
				if (plein[Math.round(y + v) * l + Math.round(x + u)]) libre = false
		if (libre) rond(x, y, r, q.rang * LETTRE + 0.12, q.rouge ? 1 : 0)
	}

	for (let i = 0; i < plein.length; i++) if (plein[i]) plein[i] = 1
	const dedans = distances(plein, l, h, 0)
	const dehors = distances(plein, l, h, 1)
	const masque = Float32Array.from(plein, (v, i) => (encre[i] ? encre[i] / 255 : v))
	const fin = flouter(masque, l, h, Math.max(1, Math.round(E * 0.007)))
	const gros = flouter(masque, l, h, Math.max(1, Math.round(E * 0.018)))

	// Autour des lettres, le papier prend l'heure et la teinte du trait le plus proche : pour l'ombre, le gras et la lueur.
	const tour = Math.round(E * 0.16)
	let bord: number[] = []
	for (let i = 0; i < plein.length; i++) if (plein[i] && dedans[i] <= 1.5) bord.push(i)
	for (let k = 0; k < tour && bord.length; k++) {
		const suite: number[] = []
		for (const i of bord)
			for (const j of [i + 1, i - 1, i + l, i - l]) {
				if (j < 0 || j >= plein.length || plein[j] || arrivee[j] < 1e3) continue
				arrivee[j] = arrivee[i]
				rouges[j] = rouges[i]
				suite.push(j)
			}
		bord = suite
	}

	const donnees = new Float32Array(l * h * 4)
	for (let i = 0; i < plein.length; i++) {
		donnees[i * 4] = arrivee[i]
		// au bord même, la transparence de la lettre dit où passe son contour, mieux qu'un pixel entier
		const net = plein[i] ? dedans[i] - 0.5 : 0.5 - dehors[i]
		donnees[i * 4 + 1] = Math.abs(net) < 0.6 && encre[i] ? encre[i] / 255 - 0.5 : net
		donnees[i * 4 + 2] = rouges[i]
		donnees[i * 4 + 3] = fin[i] * 0.4 + gros[i] * 0.6
	}
	return { donnees, duree: derniere + 0.4, h, l }
}
