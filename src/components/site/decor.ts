/**
 * Le mobilier d'une pièce. Les textes et les images de la page changent (administration, largeur d'écran) : chaque objet
 * cherche donc lui-même une place libre le long des murs, et renonce s'il devait toucher un mot, une image ou une porte.
 */
import { DECORS, type Decor, type NomObjet, OBJETS, type Objet } from './objets'

export type Rect = { b: number; d: number; g: number; h: number }
type Cadre = { h: number; l: number; x: number; y: number }

const touche = (a: Rect, b: Rect) => a.g < b.d && a.d > b.g && a.h < b.b && a.b > b.h
const PLEINS = 'img, .bouton, button, input, select, textarea, iframe, video, summary, .carton, .icone, .prix'

/** Tout ce qui se lit ou se touche dans la pièce et juste autour, dans le repère de l'hôte. */
function encombrement(hote: HTMLElement, origine: DOMRect, air: number): Rect[] {
	const pris: Rect[] = []
	const ajouter = (r: DOMRect, marge = air) => {
		if (r.width < 3 || r.height < 3) return
		pris.push({
			b: r.bottom - origine.top + marge,
			d: r.right - origine.left + marge,
			g: r.left - origine.left - marge,
			h: r.top - origine.top - marge,
		})
	}
	for (const salle of hote.querySelectorAll(':scope > .salle')) {
		const mots = document.createTreeWalker(salle, NodeFilter.SHOW_TEXT)
		const portee = document.createRange()
		while (mots.nextNode()) {
			if (!mots.currentNode.textContent?.trim()) continue
			portee.selectNodeContents(mots.currentNode)
			// une description repliée ne prend que la place qu'elle montre
			const replie = mots.currentNode.parentElement?.closest('.produit-texte')?.getBoundingClientRect()
			for (const r of portee.getClientRects()) if (!replie || r.top < replie.bottom) ajouter(r)
		}
		for (const e of salle.querySelectorAll(PLEINS)) ajouter(e.getBoundingClientRect())
		// Une affiche qui suit le défilement passe partout dans sa salle : toute sa colonne est prise.
		const fond = salle.getBoundingClientRect()
		for (const e of salle.querySelectorAll(':scope > *, :scope > * > *')) {
			if (getComputedStyle(e).position !== 'sticky') continue
			const r = e.getBoundingClientRect()
			ajouter(new DOMRect(r.left, fond.top, r.width, fond.height))
		}
	}
	// Les blocs posés sur la carte, au-dessus ou au-dessous de la pièce.
	for (const e of document.querySelectorAll('main :is(.titre-bande, [data-vierge], .mention)'))
		if (!hote.contains(e)) ajouter(e.getBoundingClientRect(), 14)
	return pris
}

export function meubler(hote: HTMLElement, decor: Decor) {
	const couche = document.createElement('div')
	couche.className = 'piece-decor'
	couche.setAttribute('aria-hidden', 'true')
	const poses = new Map<NomObjet, { boite: HTMLElement; centre: [number, number]; salle: number }>()

	const element = (nom: NomObjet) => {
		const objet: Objet = OBJETS[nom]
		const boite = document.createElement('span')
		boite.className = 'objet'
		boite.dataset.objet = nom
		if (objet.vie) boite.dataset.vie = objet.vie
		const image = new Image()
		image.alt = ''
		image.decoding = 'async'
		image.src = `/assets/objets/${nom}.webp`
		boite.append(image)
		// Ce qui flotte laisse son ombre au sol : la même image, coupée en deux.
		if (objet.vie === 'flotte' || objet.vie === 'vole') boite.append(image.cloneNode())
		return boite
	}

	/**
	 * Pose, déplace ou retire les objets selon la place qui reste. La pièce se voit du sud et d'un peu haut : les pieds
	 * restent toujours sur le sol ; la tête peut dépasser du mur du nord, qui est derrière ; le mur du sud, devant, n'est
	 * jamais traversé. Même échelle pour tous, et le plus au sud passe devant.
	 */
	const ranger = (salles: Cadre[], portes: Rect[], murs: { epais: number; haut: number }) => {
		const origine = hote.getBoundingClientRect()
		if (!origine.width) return
		const petit = origine.width < 700
		const echelle = petit ? 0.66 : origine.width < 1100 ? 0.94 : 1.12
		const ecran = document.documentElement.clientWidth
		const pris = [...encombrement(hote, origine, petit ? 5 : 10), ...portes]
		const [bord, limite] = [4 - origine.left, ecran - origine.left - 4]
		const reste: NomObjet[] = [...DECORS[decor]]
		const gardes = new Set<NomObjet>()

		const essayer = (nom: NomObjet, s: Cadre, i: number, tour: number) => {
			const objet: Objet = OBJETS[nom]
			const [l, h] = [objet.l * echelle, objet.h * echelle]
			const jeu = petit ? 3 : 7
			const [gauche, droite] = [s.x + jeu, s.x + s.l - l - jeu]
			const course = droite - gauche
			if (course < l * 0.4) return null
			/** au pied du mur du nord, le plus avancé possible dans la salle, et au moins de sa propre profondeur */
			const nords = [0.85, 0.62, 0.44, 0.3].map(part => s.y - h + Math.max(petit ? 10 : 18, h * part))
			const sud = s.y + s.h - h - (petit ? 3 : 7)
			const pas = Math.max(7, course / 60)
			/** du coin vers le milieu, le long d'un mur couché */
			const lelong = (y: number, est: boolean) =>
				Array.from({ length: Math.ceil(course / pas) }, (_, k) => [est ? droite - k * pas : gauche + k * pas, y])
			/** du sud vers le nord, le long d'un mur debout */
			const debout = (x: number) =>
				Array.from({ length: Math.max(0, Math.floor((sud - s.y) / 22)) }, (_, k) => [x, sud - k * 22])
			const est = (i + tour) % 2 === 0
			const chemins = {
				coin: [[[s.x + s.l - l, s.y - murs.haut]]],
				fond: nords.flatMap(y => [lelong(y, est), lelong(y, !est)]),
				// le bas de la ferrure sur la face du mur, la flamme au-dessus de lui
				mur: [Array.from({ length: 24 }, (_, k) => [gauche + course * ((0.3 + k * 0.137) % 1), s.y - h - 3])],
				sol:
					objet.vie === 'fuit'
						? [lelong(sud, est), lelong(sud, !est), lelong(nords[0], est)]
						: tour % 2
							? [lelong(sud, est), lelong(sud, !est), debout(est ? droite : gauche), ...nords.map(y => lelong(y, est))]
							: [...nords.flatMap(y => [lelong(y, est), lelong(y, !est)]), lelong(sud, est), lelong(sud, !est)],
			}[objet.place ?? 'sol']
			for (const chemin of chemins)
				for (const [x, y] of chemin) {
					const place = { b: y + h, d: x + l, g: x, h: y }
					if (place.g < bord || place.d > limite || pris.some(p => touche(place, p))) continue
					return place
				}
			return null
		}

		const poser = (s: Cadre, i: number, tour: number) => {
			for (const [k, nom] of reste.entries()) {
				const place = essayer(nom, s, i, tour)
				if (!place) continue
				reste.splice(k, 1)
				gardes.add(nom)
				// autour de lui, assez de vide pour qu'il se regarde seul
				const air = petit ? 14 : 44
				pris.push({ b: place.b + 6, d: place.d + air, g: place.g - air, h: place.h - 6 })
				const pose = poses.get(nom)
				const boite = pose?.boite ?? element(nom)
				boite.style.cssText = `left:${place.g.toFixed(1)}px;top:${place.h.toFixed(1)}px;width:${(place.d - place.g).toFixed(1)}px;height:${(place.b - place.h).toFixed(1)}px;z-index:${Math.max(0, Math.round(place.b))};--rang:${tour};--sens:${place.g + place.d > 2 * s.x + s.l ? 1 : -1}`
				if (!pose) couche.append(boite)
				poses.set(nom, { boite, centre: [(place.g + place.d) / 2, (place.h + place.b) / 2], salle: i })
				return
			}
		}
		// Un objet par salle d'abord, puis d'autres aux salles assez grandes : aucune ne reste vide pendant qu'une autre déborde.
		const envies = salles.map(s =>
			petit ? Math.min(3, 1 + Math.round((s.l * s.h) / 160000)) : Math.min(6, 2 + Math.round((s.l * s.h) / 160000))
		)
		for (let tour = 0; tour < 6; tour++) for (const [i, s] of salles.entries()) if (tour < envies[i]) poser(s, i, tour)
		for (const [nom, { boite }] of poses)
			if (!gardes.has(nom)) {
				boite.remove()
				poses.delete(nom)
			}
	}

	/** Une salle vient de se bâtir : ses objets arrivent, comme des pions qu'on pose. */
	const montrer = (salle: number, tout: boolean) => {
		for (const p of poses.values())
			if (p.salle === salle && !p.boite.dataset.pose) p.boite.dataset.pose = tout ? 'la' : 'arrive'
	}

	// La souris qui passe tout près fait sursauter les objets, et fuir les rats.
	let attend = false
	const approcher = (e: PointerEvent) => {
		if (attend || e.pointerType !== 'mouse') return
		attend = true
		requestAnimationFrame(() => {
			attend = false
			const { left, top } = hote.getBoundingClientRect()
			for (const { boite, centre } of poses.values()) {
				if (!boite.dataset.pose || boite.dataset.surpris !== undefined) continue
				if (Math.hypot(e.clientX - left - centre[0], e.clientY - top - centre[1]) > 74) continue
				boite.dataset.surpris = ''
				window.setTimeout(() => delete boite.dataset.surpris, boite.dataset.vie === 'fuit' ? 3600 : 900)
			}
		})
	}
	hote.addEventListener('pointermove', approcher, { passive: true })

	return {
		couche,
		fermer: () => {
			hote.removeEventListener('pointermove', approcher)
			couche.remove()
		},
		montrer,
		ranger,
	}
}
