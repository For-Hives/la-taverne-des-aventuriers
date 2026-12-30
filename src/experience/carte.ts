import {
	CatmullRomCurve3,
	DoubleSide,
	ImageBitmapLoader,
	InstancedBufferAttribute,
	InstancedBufferGeometry,
	LinearMipmapLinearFilter,
	LinearSRGBColorSpace,
	Mesh,
	MirroredRepeatWrapping,
	OrthographicCamera,
	PlaneGeometry,
	Scene,
	ShaderMaterial,
	Texture,
	TextureLoader,
	Vector2,
	Vector3,
	Vector4,
	WebGLRenderer,
} from 'three'
import chemin from './chemin.json'
import { DUREE_ENCRE, melanger, ouvrirChoregraphie, type Vue } from './choregraphie'
import * as S from './shaders'

const DOSSIER = '/assets/v2'
/** Positions en pixels du dessin d'origine (1520 × 784), que `suite.webp` prolonge vers le sud. */
const LARGEUR = 1520
const NORD = 784
const HAUTEUR = 2720
/** Haut de la taverne de l'arrivée. */
const TOIT = 2210
/** Poussée maximale du pied de page sur la carte, en px : au-delà, la taverne passerait sous la navigation. */
const POUSSEE = 84
/** Haut des cheminées de la taverne de départ sur la carte, et espace que l'encre laisse sous un texte, en px. */
const TOIT_DEPART = 512
const MARGE_TOIT = 40
/** Place occupée sur la carte par ceux qui attendent devant la taverne (voir HOTES dans shaders.ts). */
const HOTES = { bas: 2440, droite: 935, gauche: 612, haut: 2372 }
const ZONES = 6
/** Les dessins faits main posés sur la carte (voir scripts/carte/composer.py) : centre et demi-taille. */
const OBJETS = [
	[1166, 1136, 48, 60], // les dés
	[1231, 1642, 50, 60], // le petit dragon
	[510, 1957, 62, 92], // le grand cristal
	[641, 2015, 78, 56], // les cristaux
	[925, 1961, 52, 40], // les pierres à runes
] as const
/** Les deux tavernes, au départ et à l'arrivée des pas. */
const TAVERNES = [
	[692, 598, 104, 96],
	[761, 2292, 104, 96],
] as const
const DENSITE_MIN = 0.7

/** Bloc de texte, en pixels de page. */
export type Zone = { bas: number; droite: number; gauche: number; haut: number }

/** Garde la vue sur la carte : au plus une marge de papier nu au-delà de son bord. */
const borner = (centre: number, vue: number, taille: number, marge: number) => {
	if (vue > taille + marge * 2) return taille / 2
	return Math.min(taille + marge - vue / 2, Math.max(vue / 2 - marge, centre))
}

type Choregraphie = Awaited<ReturnType<typeof ouvrirChoregraphie>>
/** Ce que la page demande de voir. `bout` : les pas arrivent à la porte. `depart` : le titre de l'accueil est là.
 * `lieu` : une page autre que l'accueil, dont le dessin remplit tout l'écran. */
export type Visee = {
	bout: boolean
	depart: boolean
	lieu: boolean
	vue: (c: Choregraphie, portrait: boolean) => Vue
}

/**
 * L'image est décodée à part, sans figer la page ; Safari, qui retourne mal ces images-là, garde le chemin ordinaire.
 */
async function charger(adresse: string): Promise<Texture> {
	const safari = /^((?!chrome|android|crios|fxios).)*safari/i.test(navigator.userAgent)
	if (safari || !('createImageBitmap' in window)) return new TextureLoader().loadAsync(adresse)
	const chargeur = new ImageBitmapLoader()
	chargeur.setOptions({ colorSpaceConversion: 'none', imageOrientation: 'flipY', premultiplyAlpha: 'none' })
	const texture = new Texture(await chargeur.loadAsync(adresse))
	texture.flipY = false
	texture.needsUpdate = true
	return texture
}

export class Carte {
	private demandee = false
	/** ce qu'on accepte de voir au-delà des côtés de la carte, en pixels du dessin */
	private bord = 260
	private renderer: WebGLRenderer
	private scene = new Scene()
	private camera = new OrthographicCamera()
	private communs = {
		uCentre: { value: new Vector2() },
		uEchelle: { value: 1 },
		uEcran: { value: new Vector2(1, 1) },
		uOeil: { value: new Vector2() },
		uZones: { value: Array.from({ length: ZONES }, () => new Vector4()) },
	}
	private carte!: ShaderMaterial
	private pas!: ShaderMaterial
	private traces?: Mesh
	/** Point le plus au sud atteint à chaque pas : dit combien de pas montrer pour une hauteur de carte. */
	private descente: number[] = []
	private etroit?: boolean
	private marche = 0
	private front = 0
	private arrivee = 0
	private choregraphie!: Choregraphie
	private jetables: { dispose(): void }[] = []
	private compilee = false
	private ferme = false
	private suiteLa = false
	private image = 0
	private dernier = 0
	private lenteurs = 0
	/** La dernière fois que la page ou le curseur ont bougé. */
	private remue = 0
	private densite: number
	private temps = 0
	private encre = 0
	private visee?: Visee
	private vue?: Vue
	/** De 0 à 1 : la carte part doucement quand on change de page. */
	private elan = 1
	private zones: Zone[] = []
	private feuilles: Zone[] = []
	private calme = 0
	private curseur = new Vector2()
	private regard = new Vector2()
	studio = false

	/** `abandon` : prévient que la machine ne suit pas, même à la plus basse définition. */
	constructor(
		private canvas: HTMLCanvasElement,
		private abandon: () => void
	) {
		this.renderer = new WebGLRenderer({ antialias: false, canvas })
		this.renderer.outputColorSpace = LinearSRGBColorSpace
		this.densite = Math.min(window.devicePixelRatio, 2)
	}

	private matiere(fragmentShader: string, vertexShader: string, uniforms: ShaderMaterial['uniforms']) {
		const m = new ShaderMaterial({
			depthTest: false,
			depthWrite: false,
			fragmentShader: S.COMMUN + fragmentShader,
			uniforms: { ...this.communs, ...uniforms },
			vertexShader: S.COMMUN + vertexShader,
		})
		this.jetables.push(m)
		return m
	}

	private async texture(nom: string, dossier = DOSSIER): Promise<Texture> {
		const t = await charger(`${dossier}/${nom}.webp`)
		if (this.ferme) t.dispose()
		t.minFilter = LinearMipmapLinearFilter
		t.anisotropy = 4
		this.jetables.push(t)
		return t
	}

	/** Les deux grands dessins existent en plus petit : un téléphone n'a pas à charger ceux d'un grand écran. */
	private dessin(nom: string) {
		return this.texture(Math.min(window.innerWidth, window.innerHeight) < 600 ? `${nom}-petit` : nom)
	}

	async preparer() {
		const [choregraphie, dessin, parchemin, relief, matiere] = await Promise.all([
			ouvrirChoregraphie(),
			this.dessin('dessin'),
			this.texture('parchemin'),
			this.texture('relief'),
			this.texture('bg_texture', '/assets/images'),
		])
		if (this.ferme) return
		this.choregraphie = choregraphie
		matiere.wrapS = matiere.wrapT = MirroredRepeatWrapping
		this.carte = this.matiere(S.CARTE_FRAGMENT, S.PLEIN_VERTEX, {
			uArrivee: { value: 0 },
			uCalme: { value: 0 },
			uDessin: { value: dessin },
			uEncre: { value: 0 },
			uFermete: { value: 1 },
			uFront: { value: 0 },
			uHotes: { value: 1 },
			uMatiere: { value: matiere },
			uPli: { value: 0 },
			uObjets: { value: OBJETS.map(o => new Vector4(...o)) },
			uParchemin: { value: parchemin },
			uPresents: { value: OBJETS.map(() => 1) },
			uRelief: { value: relief },
			uReliefSuite: { value: relief },
			uSuite: { value: dessin },
			uSuiteLa: { value: 0 },
			uTavernes: { value: new Vector2() },
		})
		this.poser(new PlaneGeometry(2, 2), this.carte, 0)
		this.redimensionner()
		await this.renderer.compileAsync(this.scene, this.camera)
		this.compilee = true
	}

	/** Demande la suite de la carte, une seule fois : qui ne descend pas sous l'accueil n'a pas à la télécharger. */
	suite() {
		if (this.demandee) return
		this.demandee = true
		this.prolonger().catch(() => {
			// Fichier manquant : la page reste entière, sur du papier nu.
		})
	}

	/** La suite de la carte arrive après l'accueil, sans le retarder ; en attendant, le papier y reste nu. */
	private async prolonger() {
		const [suite, relief] = await Promise.all([this.dessin('suite'), this.texture('relief-suite')])
		if (this.ferme) return
		// Envoi à la carte graphique entre deux images, puis l'encre monte en fondu (voir `dessiner`).
		this.renderer.initTexture(suite)
		this.renderer.initTexture(relief)
		this.carte.uniforms.uSuite.value = suite
		this.carte.uniforms.uReliefSuite.value = relief
		this.suiteLa = true
	}

	private poser(g: PlaneGeometry | InstancedBufferGeometry, m: ShaderMaterial, ordre: number) {
		const mesh = new Mesh(g, m)
		mesh.frustumCulled = false
		mesh.renderOrder = ordre
		this.scene.add(mesh)
		return mesh
	}

	/** Le chemin des pas ; sur un écran étroit, il passe derrière le titre des quêtes au lieu de le contourner. */
	private marcher(portrait: boolean) {
		const points = [...chemin.depart, ...chemin[portrait ? 'portrait' : 'paysage'], ...chemin.arrivee]
		const courbe = new CatmullRomCurve3(points.map(([x, y]) => new Vector3(x, y, 0)))
		const n = Math.round(courbe.getLength() / 15)
		const pas = new Float32Array(n * 4)
		this.descente = []
		let sud = 0
		for (let i = 0; i < n; i++) {
			const p = courbe.getPointAt(i / (n - 1))
			const t = courbe.getTangentAt(i / (n - 1))
			const cote = i % 2 ? 5 : -5
			pas.set([p.x - t.y * cote, p.y + t.x * cote, Math.atan2(t.y, t.x) + Math.PI / 2, i], i * 4)
			sud = Math.max(sud, p.y)
			this.descente.push(sud)
		}
		const quad = new PlaneGeometry(1, 1)
		const g = new InstancedBufferGeometry()
		g.setAttribute('position', quad.getAttribute('position'))
		g.setIndex(quad.getIndex())
		g.setAttribute('aPas', new InstancedBufferAttribute(pas, 4))
		g.instanceCount = n
		if (this.traces) {
			this.traces.geometry.dispose()
			this.traces.geometry = g
			return
		}
		this.pas = this.matiere(S.PAS_FRAGMENT, S.PAS_VERTEX, { uPas: { value: 0 } })
		this.pas.transparent = true
		this.pas.side = DoubleSide
		this.traces = this.poser(g, this.pas, 1)
	}

	/** `encree` : la carte a déjà été vue, l'encre est sèche. */
	demarrer(encree: boolean) {
		this.encre = encree ? DUREE_ENCRE : 0
		this.vue = undefined
		this.dessiner(0)
		// Arrivé par une ancre ou en revenant sur la page : ce qui est au-dessus est déjà encré.
		this.front = this.communs.uCentre.value.y
		// Les pas sont déjà presque à la porte quand on ouvre directement la page qui y mène.
		this.marche = encree ? (this.visee?.bout ? this.descente.length - 14 : 8) : 0
		this.reprendre()
	}

	viser(visee: Visee) {
		this.visee = visee
		this.remue = performance.now()
	}

	/** Une autre page s'ouvre : la carte prend son élan et glisse jusqu'à son lieu. */
	voyager() {
		this.elan = 0
		this.remue = performance.now()
	}

	/** Blocs de texte sous lesquels le papier reste nu. */
	degager(zones: Zone[]) {
		this.zones = zones
	}

	/** Feuilles ouvertes : tant qu'on en lit une, l'encre de la carte pâlit pour laisser parler le texte. */
	calmer(feuilles: Zone[]) {
		this.feuilles = feuilles
	}

	/** Curseur, de -1 à 1 : le regard se décale à peine. */
	pointer(x: number, y: number) {
		this.curseur.set(x, y)
		this.remue = performance.now()
	}

	/** Image arrêtée sur la vue demandée, toute encrée, pour préparer les visuels fixes. */
	figer() {
		this.pause()
		this.encre = DUREE_ENCRE
		this.vue = undefined
		this.temps = this.calme = 0
		if (this.suiteLa) this.carte.uniforms.uSuiteLa.value = 1
		this.marche = 8
		this.front = HAUTEUR
		this.curseur.set(0, 0)
		this.regard.set(0, 0)
		this.dessiner(0)
	}

	reprendre() {
		if (this.image || this.ferme) return
		this.dernier = performance.now()
		this.lenteurs = 0
		const boucle = (t: number) => {
			this.image = requestAnimationFrame(boucle)
			const ecart = Math.max(0, (t - this.dernier) / 1000)
			// Plus rien ne bouge que le lent balancement du papier : une image sur deux suffit, et le téléphone chauffe moins.
			const repos = t - this.remue > 5000 && this.encre > DUREE_ENCRE
			if (repos && ecart < 0.028) return
			this.dernier = t
			this.dessiner(Math.min(0.1, ecart))
			if (!repos || ecart > 0.09) this.surveiller(ecart)
		}
		this.image = requestAnimationFrame(boucle)
	}

	pause() {
		cancelAnimationFrame(this.image)
		this.image = 0
	}

	/**
	 * Machine trop juste : on baisse la définition par paliers, jamais l'animation. Et si même la plus basse ne suffit pas
	 * (pas de carte graphique), la carte s'arrête et laisse la place à l'image fixe : la page doit rester vive. 30 images
	 * par seconde, le rythme d'un téléphone en économie d'énergie, n'est pas une lenteur.
	 */
	private surveiller(ecart: number) {
		if (ecart < 0.037) {
			this.lenteurs = Math.max(0, this.lenteurs - 0.6)
			return
		}
		this.lenteurs += ecart > 0.09 ? 4 : 1
		if (this.lenteurs <= 26) return
		this.lenteurs = 0
		if (this.densite > DENSITE_MIN) {
			this.densite = Math.max(DENSITE_MIN, this.densite * (ecart > 0.09 ? 0.6 : 0.82))
			this.redimensionner()
		} else if (ecart > 0.09) {
			this.pause()
			this.abandon()
		}
	}

	redimensionner() {
		const { clientHeight: h, clientWidth: l } = this.canvas
		if (!l || !h) return
		if (this.etroit !== l / h < 0.9) {
			this.etroit = l / h < 0.9
			this.vue = undefined
			this.marcher(this.etroit)
		}
		const taille = this.renderer.getSize(new Vector2())
		if (taille.x === l && taille.y === h && this.renderer.getPixelRatio() === this.densite) return
		this.renderer.setPixelRatio(this.densite)
		this.renderer.setSize(l, h, false)
		this.communs.uEcran.value.set(l, h)
		// Changer la taille efface la toile : on redessine aussitôt, sinon elle reste vide le temps d'une image.
		if (this.compilee && !this.ferme) this.dessiner(0)
	}

	private dessiner(dt: number) {
		this.temps += dt
		this.encre += dt
		if (!this.visee) return
		const { x: l, y: h } = this.communs.uEcran.value
		const portrait = l / h < 0.9
		// La vue rejoint lentement l'endroit demandé par le défilement.
		this.elan = Math.min(1, this.elan + dt / 1.1)
		const voulue = this.visee.vue(this.choregraphie, portrait)
		const suivi = this.vue ? 1 - Math.exp(-dt * 2.2 * this.elan ** 2) : 1
		this.vue = this.vue ? melanger(this.vue, voulue, suivi) : voulue
		// L'accueil laisse le papier nu sous son titre, à gauche du dessin ; ailleurs, on ne voit jamais où la carte s'arrête.
		this.bord += ((this.visee.lieu ? -45 : 260) - this.bord) * suivi
		const v = this.studio ? this.choregraphie.vueLibre(portrait) : this.vue
		// Écran presque carré (tablette couchée) : on recule d'un pas, pour que le lieu tienne entier en face de son titre.
		const zoom = portrait ? v.zoom : Math.max(v.zoom * Math.min(1, l / h / 1.6), Math.min(v.zoom, 1.24))
		const echelle = Math.max(l / LARGEUR, h / NORD) * zoom
		this.communs.uEchelle.value = echelle
		this.communs.uCentre.value.set(
			borner(v.x - ((v.gauche - 0.5) * l) / echelle, l / echelle, LARGEUR, portrait ? 24 : this.bord),
			borner(v.y - ((v.haut - 0.5) * h) / echelle, h / echelle, HAUTEUR, portrait ? 60 : 24)
		)

		const centre = this.communs.uCentre.value
		if (portrait) {
			// En bas de page, les liens du pied poussent la carte vers le haut pour ne pas recouvrir les hôtes.
			const fin = Math.max(0, ...this.feuilles.map(f => f.bas))
			const liens = Math.min(...this.zones.filter(z => z.haut > fin).map(z => z.haut)) - window.scrollY
			const gene = h / 2 + (HOTES.bas - centre.y) * echelle + 6 - liens
			centre.y += Math.min(POUSSEE, Math.max(0, gene)) / echelle
			// À l'accueil, un texte plus long la pousse vers le bas : le toit de la taverne ne s'efface jamais sous les boutons.
			const texte = this.visee.depart ? (this.zones[0]?.bas ?? 0) - window.scrollY + MARGE_TOIT : 0
			const toitDepart = h / 2 + (TOIT_DEPART - centre.y) * echelle
			// La poussée s'éteint à mesure que ce texte quitte l'écran : la carte ne saute pas.
			const reste = Math.min(1, Math.max(0, (texte - h * 0.08) / (h * 0.3)))
			centre.y -= (Math.min(h * 0.4, Math.max(0, texte - toitDepart)) * reste * reste * (3 - 2 * reste)) / echelle
		}
		// Les pas marchent devant le visiteur, un peu sous le milieu de l'écran, jusqu'à la porte.
		const tete = centre.y + (h / echelle) * 0.13
		const rang = this.descente.findIndex(y => y > tete)
		const voulu = this.visee.bout || rang < 0 ? this.descente.length + 2 : Math.max(8, rang)
		this.marche += (voulu - this.marche) * (1 - Math.exp(-dt * 2.4))
		// L'encre gagne le bas de l'écran et ne se retire plus.
		const bas = centre.y + h / echelle / 2 + 130
		if (bas > this.front) this.front += (bas - this.front) * (1 - Math.exp(-dt * 2.6))
		// Qui descend sans attendre la fin de l'ouverture ne traverse pas une carte vide : l'encre se presse.
		if (!this.visee.depart && this.encre < DUREE_ENCRE) this.encre += dt * 4
		// La taverne attend que la dernière feuille soit passée : on doit la voir se dessiner en entier.
		const toit = h / 2 + (TOIT - centre.y) * echelle
		const cachee = this.feuilles.some(
			f => f.bas - window.scrollY > toit && f.haut - window.scrollY < toit + 185 * echelle
		)
		if (!cachee && this.marche > this.descente.length - 3) {
			// Sur un écran très bas, les liens du pied prennent la place des hôtes : la taverne reste seule.
			const pris = this.zones.some(
				z =>
					z.haut - window.scrollY < h / 2 + (HOTES.bas - centre.y) * echelle &&
					z.bas - window.scrollY > h / 2 + (HOTES.haut - centre.y) * echelle &&
					z.gauche < l / 2 + (HOTES.droite - centre.x) * echelle &&
					z.droite > l / 2 + (HOTES.gauche - centre.x) * echelle
			)
			this.arrivee = pris && this.arrivee >= 1 ? Math.max(1, this.arrivee - dt) : Math.min(2.2, this.arrivee + dt / 1.8)
		}

		const u = this.carte.uniforms
		if (this.suiteLa) u.uSuiteLa.value = Math.min(1, u.uSuiteLa.value + (dt || 0) * 1.6)
		// Trait agrandi : on resserre ses bords, pour garder la netteté d'une plume au lieu d'un flou.
		u.uFermete.value = 1 + Math.min(1.5, Math.max(0, echelle * this.densite - 1.3) * 0.75)

		const t = this.temps
		this.regard.lerp(this.curseur, 1 - Math.exp(-dt * 1.6))
		this.communs.uOeil.value.set(
			Math.sin(t * 0.23) * 6 - this.regard.x * 11,
			Math.sin(t * 0.17 + 1) * 4 - this.regard.y * 7
		)

		const defile = window.scrollY
		const visibles = this.zones.filter(z => z.bas - defile > -200 && z.haut - defile < h + 200)
		for (const [i, zone] of this.communs.uZones.value.entries()) {
			const z = visibles[i]
			if (!z) zone.set(0, 0, 0, 0)
			else
				zone.set(
					(z.gauche + z.droite) / 2,
					(z.haut + z.bas) / 2 - defile,
					(z.droite - z.gauche) / 2,
					(z.bas - z.haut) / 2
				)
		}
		// Un texte ne coupe jamais un dessin en deux : s'il le touche, le dessin s'efface tout entier.
		const garder = (avant: number, [ox, oy, ol, oh]: readonly [number, number, number, number]) => {
			const [x, y] = [l / 2 + (ox - centre.x) * echelle, h / 2 + (oy - centre.y) * echelle]
			const touche = visibles.some(
				z =>
					z.gauche < x + ol * echelle &&
					z.droite > x - ol * echelle &&
					z.haut - defile < y + oh * echelle &&
					z.bas - defile > y - oh * echelle
			)
			// Il s'efface plus vite qu'il ne revient : la carte qui glisse vers une autre page ne passe pas sous son titre.
			const pas = dt ? dt / (touche ? 0.2 : 0.7) : 1
			return Math.min(1, Math.max(0, avant + (touche ? -pas : pas)))
		}
		const presents = u.uPresents.value as number[]
		for (const [i, objet] of OBJETS.entries()) presents[i] = garder(presents[i], objet)
		const tavernes = u.uTavernes.value as Vector2
		tavernes.set(garder(tavernes.x, TAVERNES[0]), garder(tavernes.y, TAVERNES[1]))
		// une salle posée sur eux n'en laisserait que des têtes, ou des pieds
		u.uHotes.value = garder(u.uHotes.value, [
			(HOTES.gauche + HOTES.droite) / 2,
			(HOTES.haut + HOTES.bas) / 2 - 12,
			(HOTES.droite - HOTES.gauche) / 2,
			(HOTES.bas - HOTES.haut) / 2 + 12,
		])
		const lu = this.feuilles.reduce(
			(s, f) => s + Math.max(0, Math.min(f.bas - defile, h) - Math.max(f.haut - defile, 0)),
			0
		)
		this.calme += (Math.min(1, (lu / h) * 1.7) - this.calme) * (1 - Math.exp(-dt * 1.8))
		u.uFront.value = this.front
		u.uArrivee.value = this.arrivee
		u.uCalme.value = this.calme
		u.uEncre.value = this.choregraphie.encre(this.encre)
		const pli = Math.min(1, Math.max(0, (3.4 - this.encre) / 2.8))
		u.uPli.value = pli * pli * (3 - 2 * pli)
		this.pas.uniforms.uPas.value = this.marche
		this.renderer.render(this.scene, this.camera)
	}

	fermer() {
		this.ferme = true
		this.pause()
		this.scene.traverse(o => o instanceof Mesh && o.geometry.dispose())
		for (const j of this.jetables) j.dispose()
		this.renderer.dispose()
	}
}
