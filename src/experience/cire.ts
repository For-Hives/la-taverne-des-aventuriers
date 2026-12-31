/**
 * Le titre de l'accueil, coulé à la cire chaude. Le vrai titre reste dans la page : on relève la place exacte de chaque
 * mot, on en tire une carte de relief, puis la cire suit les traits lettre après lettre, brillante, et fige en refroidissant.
 */
import type { Case, Relief, Titre } from './coulee'

/** Au-delà, tout est froid : plus une image n'est calculée. En s, après la dernière goutte. */
const REFROIDIR = 3.2
/** L'âge d'une cire posée déjà froide, en s. */
const FROIDE = 100

const SOMMET = `#version 300 es
in vec2 p; out vec2 v;
void main() { v = vec2(p.x * .5 + .5, .5 - p.y * .5); gl_Position = vec4(p, 0., 1.); }`

/** relief : r = arrivée de la cire (s), g = distance au bord (px, positive dedans), b = lettre rouge, a = épaisseur */
const FOND = `#version 300 es
precision highp float;
in vec2 v; out vec4 sortie;
uniform sampler2D relief;
uniform vec2 taille;
uniform float t, em, chaleur;
uniform vec2 souris;

float alea(vec2 q) { return fract(sin(dot(q, vec2(127.1, 311.7))) * 43758.5453); }
float bruit(vec2 q) {
	vec2 i = floor(q), f = fract(q); f = f * f * (3. - 2. * f);
	return mix(mix(alea(i), alea(i + vec2(1, 0)), f.x), mix(alea(i + vec2(0, 1)), alea(i + vec2(1, 1)), f.x), f.y);
}

/** hauteur de la cire : bombée, un bourrelet au front de coulée, une peau à peine froissée une fois froide */
float hauteur(vec2 u) {
	vec4 r = texture(relief, u);
	float age = t - r.r;
	vec2 q = u * taille / em;
	float peau = bruit(q * 26.) * .035 + bruit(q * 9.) * .07;
	return r.a * (.72 + .28 * smoothstep(0., .5, age)) + .34 * exp(-age * age * 70.) * r.a + peau * r.a * smoothstep(.2, 2.4, age);
}

void main() {
	vec4 r = texture(relief, v);
	vec2 px = 1. / taille;
	vec2 q = v * taille / em;
	float age = t - r.r + (bruit(q * 22.) - .5) * .05;
	// un filet d'abord, qui s'élargit jusqu'aux bords de la lettre
	float pris = 1. - exp(-max(age, 0.) * 8.);
	float seuil = mix(em * .05, -em * .011 - (bruit(q * 13.) - .5) * em * .012, pris);
	float fin = max(.75, fwidth(r.g) * .8);
	float cire = smoothstep(seuil - fin, seuil + fin, r.g) * step(0., age);

	// la souris réchauffe la cire sous elle
	float pres = chaleur * exp(-dot(v * taille - souris, v * taille - souris) / (em * em * .16));
	float feu = clamp(max(exp(-max(age, 0.) * 1.45), pres * .8), 0., 1.) * step(0., age);

	float pas = max(1., em * .011);
	vec2 e = px * pas;
	vec2 pente = vec2(hauteur(v + vec2(e.x, 0.)) - hauteur(v - vec2(e.x, 0.)), hauteur(v + vec2(0., e.y)) - hauteur(v - vec2(0., e.y)));
	vec3 n = normalize(vec3(-pente * 3.1, 1.));

	vec3 lampe = normalize(vec3(-.52, -.68, .74));
	vec3 demi = normalize(lampe + vec3(0., 0., 1.));
	float jour = dot(n, lampe);
	float eclat = pow(max(dot(n, demi), 0.), mix(34., 110., feu));
	float reflet = smoothstep(.16, .5, dot(n.xy, normalize(vec2(-.5, -.8)))) * smoothstep(.86, .5, length(n.xy));

	vec3 froide = mix(vec3(.345, .140, .070), vec3(.560, .082, .104), r.b);
	vec3 tiede = mix(vec3(.560, .190, .050), vec3(.760, .120, .080), r.b);
	vec3 vive = vec3(1., .60, .20);
	vec3 teinte = mix(froide, tiede, smoothstep(.05, .5, feu));
	teinte = mix(teinte, vive, smoothstep(.55, 1., feu) * .85);
	// là où elle est mince, la cire laisse passer la lumière
	teinte *= mix(1.22, .94, smoothstep(.15, .8, r.a));

	vec3 c = teinte * (.60 + .62 * max(jour, 0.) - .22 * max(-jour, 0.));
	c += vec3(1., .86, .68) * (eclat * mix(.72, 1., feu) + reflet * mix(.15, .26, feu));
	c += vive * feu * feu * .28;

	// au papier : l'ombre portée au sud-est, comme celle des murs, le gras qui a bu autour, et la lueur de la coulée
	vec2 dessous = vec2(em * .022, em * .034) * px;
	vec4 o = texture(relief, v - dessous);
	float ombre = smoothstep(-em * .035, em * .02, o.g) * .46 * smoothstep(0., .5, t - o.r);
	float gras = exp(min(r.g, 0.) / (em * .022)) * .17 * smoothstep(.1, 1.8, age);
	float lueur = exp(min(r.g, 0.) / (em * .05)) * feu * feu * .55 * step(0., age);

	vec3 papier = vec3(.24, .11, .04);
	float a = ombre + gras * (1. - ombre);
	vec3 fond = papier * a;
	fond = fond * (1. - lueur) + vec3(1., .55, .16) * lueur;
	a = a + lueur * .7 * (1. - a);
	sortie = vec4(mix(fond, c, cire), mix(a, 1., cire));
}`

/** Relève le titre tel que le navigateur l'a posé : la case de chaque lettre et le dessin de chaque trait. */
function relever(titre: HTMLElement, marge: number, d: number): Titre | null {
	const cadre = titre.getBoundingClientRect()
	const style = getComputedStyle(titre)
	const em = Number.parseFloat(style.fontSize)
	const [l, h] = [Math.round((cadre.width + marge * 2) * d), Math.round((cadre.height + marge * 2) * d)]
	const toile = document.createElement('canvas')
	toile.width = l
	toile.height = h
	const c = toile.getContext('2d', { willReadFrequently: true })
	if (!c || l < 10 || h < 10) return null

	// Où passe la ligne de base sous le haut d'un mot : un repère sans largeur le dit, le temps d'une mesure.
	const mots = document.createTreeWalker(titre, NodeFilter.SHOW_TEXT)
	const portee = document.createRange()
	const premier = mots.nextNode()
	if (!premier) return null
	portee.setStart(premier, 0)
	portee.setEnd(premier, 1)
	const haut = portee.getClientRects()[0]?.top ?? cadre.top
	const repere = document.createElement('span')
	repere.style.cssText = 'display:inline-block;width:0;height:0'
	titre.prepend(repere)
	const base = repere.getBoundingClientRect().bottom - haut
	repere.remove()

	c.scale(d, d)
	c.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`
	c.textBaseline = 'alphabetic'
	/** cases des lettres, dans l'ordre de lecture */
	const cases: Case[] = []
	/** ce qui s'écrit d'un seul trait, d'une seule couleur ; ses boucles restent à lui, même posées sur le voisin */
	const traits: { d: number; g: number; h: number; texte: string }[] = []
	let rang = 0
	for (let noeud: Node | null = premier; noeud; noeud = mots.nextNode()) {
		const texte = noeud.textContent ?? ''
		const rouge = noeud.parentElement?.closest('.rouge') !== null
		let trait: (typeof traits)[number] | undefined
		for (let i = 0; i < texte.length; i++) {
			portee.setStart(noeud, i)
			portee.setEnd(noeud, i + 1)
			const place = portee.getClientRects()[0]
			if (!place) continue
			const r = {
				b: place.bottom - cadre.top + marge,
				d: place.right - cadre.left + marge,
				g: place.left - cadre.left + marge,
				h: place.top - cadre.top + marge,
			}
			if (!trait || Math.abs(r.h - trait.h) > em * 0.4) {
				trait = { d: r.d, g: r.g, h: r.h, texte: '' }
				traits.push(trait)
			}
			trait.texte += texte[i]
			if (texte[i].trim()) trait.d = r.d
			if (texte[i].trim() && r.d > r.g) cases.push({ ...r, rang: rang++, rouge, trait: traits.length })
			else rang += 0.6
		}
	}
	if (!cases.length) return null
	// Entre deux couleurs, la plupart des navigateurs resserrent quand même les lettres (« Ta ») sans que leurs mesures le
	// montrent : la largeur de la ligne le dit, et la place du trait se calcule alors sur la ligne entière.
	const largeur = (mots: string) => c.measureText(mots).width
	for (const tete of traits.filter((t, i) => !i || Math.abs(t.h - traits[i - 1].h) > em * 0.4)) {
		const ligne = traits.filter(t => Math.abs(t.h - tete.h) <= em * 0.4)
		const tout = ligne.map(t => t.texte).join('')
		const reelle = ligne[ligne.length - 1].d - tete.g
		const separes = ligne.reduce((somme, t) => somme + largeur(t.texte.trimEnd() || t.texte), 0)
		if (Math.abs(reelle - largeur(tout.trimEnd())) > Math.abs(reelle - separes)) continue
		let avant = ''
		for (const t of ligne) {
			avant += t.texte
			t.g = tete.g + largeur(avant) - largeur(t.texte)
		}
	}

	return {
		base,
		cases,
		d,
		em,
		h,
		l,
		traits: traits.map(t => {
			// les boucles sortent de la case : on lit large
			const [x, y] = [Math.max(0, Math.floor((t.g - em * 0.4) * d)), Math.max(0, Math.floor((t.h - em * 0.2) * d))]
			const [bl, bh] = [
				Math.min(l - x, Math.ceil((largeur(t.texte) + em * 0.8) * d)),
				Math.min(h - y, Math.ceil(em * 1.7 * d)),
			]
			c.clearRect(0, 0, l, h)
			c.fillText(t.texte, t.g, t.h + base)
			const pixels = c.getImageData(x, y, bl, bh).data
			const alpha = new Uint8Array(bl * bh)
			for (let i = 0; i < alpha.length; i++) alpha[i] = pixels[i * 4 + 3]
			return { alpha, h: bh, l: bl, x, y }
		}),
	}
}

/** Le calcul se fait à côté de la page ; sans worker, dans la page. */
const mouler = (titre: Titre) =>
	new Promise<Relief>((resolve, reject) => {
		const ouvrier = new Worker(new URL('./coulee.worker.ts', import.meta.url), { type: 'module' })
		ouvrier.onmessage = ({ data }: MessageEvent<Relief>) => {
			ouvrier.terminate()
			resolve(data)
		}
		ouvrier.onerror = () => {
			ouvrier.terminate()
			reject(new Error('Pas de worker'))
		}
		ouvrier.postMessage(titre)
	}).catch(async () => (await import('./coulee')).mouler(titre))

/**
 * Coule le titre dans une toile posée sur lui. `coulee` : la montrer, sinon la cire est déjà froide ; `calme` : rien ne
 * bouge, même sous la souris. Rend de quoi tout défaire.
 */
export function couler(
	hote: HTMLElement,
	titre: HTMLElement,
	{
		auProcesseur,
		calme,
		coulee,
	}: { auProcesseur: (gl: WebGL2RenderingContext) => boolean; calme: boolean; coulee: boolean }
) {
	const rien = () => {
		hote.dataset.cire = 'encre'
		return () => {}
	}
	const toile = document.createElement('canvas')
	toile.className = 'cire-toile'
	toile.setAttribute('aria-hidden', 'true')
	const gl = toile.getContext('webgl2', { alpha: true, antialias: false, premultipliedAlpha: true })
	if (!gl) return rien()
	// sans carte graphique : une seule image, la cire froide
	const vivant = !calme && !auProcesseur(gl)

	const programme = gl.createProgram()
	for (const [genre, source] of [
		[gl.VERTEX_SHADER, SOMMET],
		[gl.FRAGMENT_SHADER, FOND],
	] as const) {
		const s = gl.createShader(genre)
		if (!s) return rien()
		gl.shaderSource(s, source)
		gl.compileShader(s)
		gl.attachShader(programme, s)
	}
	gl.linkProgram(programme)
	if (!gl.getProgramParameter(programme, gl.LINK_STATUS)) return rien()
	// biome-ignore lint/correctness/useHookAtTopLevel: c'est l'appel WebGL, pas un hook
	gl.useProgram(programme)
	const lieu = (nom: string) => gl.getUniformLocation(programme, nom)
	const u = { chaleur: lieu('chaleur'), em: lieu('em'), souris: lieu('souris'), t: lieu('t'), taille: lieu('taille') }
	gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
	gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
	const p = gl.getAttribLocation(programme, 'p')
	gl.enableVertexAttribArray(p)
	gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0)
	gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
	for (const [cle, valeur] of [
		[gl.TEXTURE_MIN_FILTER, gl.LINEAR],
		[gl.TEXTURE_MAG_FILTER, gl.LINEAR],
		[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
		[gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
	])
		gl.texParameteri(gl.TEXTURE_2D, cle, valeur)

	// deux points par pixel, même sur un écran ordinaire : le relief se calcule plus fin qu'il ne se montre
	const d = 2
	/** `temps` : ce que la cire a vécu, en s ; il s'arrête avec la page (onglet caché) et ne saute pas si elle peine */
	let [temps, duree, image, chaleur, marge, largeur] = [0, 0, 0, 0, 0, 0]
	let texte: string | null = ''
	let vue = 0
	let souris: [number, number] = [-1e4, -1e4]
	const peindre = () => {
		gl.uniform1f(u.t, temps)
		gl.uniform1f(u.chaleur, chaleur)
		gl.uniform2f(u.souris, ...souris)
		gl.drawArrays(gl.TRIANGLES, 0, 3)
	}
	/** Le dernier relevé demandé : un écran qu'on étire en demande plusieurs. */
	let demande = 0
	const preparer = async () => {
		const em = Number.parseFloat(getComputedStyle(titre).fontSize)
		marge = Math.round(em * 0.32)
		largeur = titre.offsetWidth
		texte = titre.textContent
		const la = ++demande
		const releve = relever(titre, marge, d)
		if (!releve) return false
		const relief = await mouler(releve)
		if (la !== demande) return false
		duree = relief.duree
		toile.width = relief.l
		toile.height = relief.h
		toile.style.cssText = `left:${titre.offsetLeft - marge}px;top:${titre.offsetTop - marge}px;width:${relief.l / d}px;height:${relief.h / d}px`
		gl.viewport(0, 0, relief.l, relief.h)
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, relief.l, relief.h, 0, gl.RGBA, gl.FLOAT, relief.donnees)
		gl.uniform2f(u.taille, relief.l, relief.h)
		gl.uniform1f(u.em, em * d)
		return gl.getError() === gl.NO_ERROR
	}
	const boucle = (maintenant: number) => {
		image = 0
		const ecart = Math.max(0, Math.min(0.1, (maintenant - vue) / 1000))
		vue = maintenant
		chaleur = Math.max(0, chaleur - ecart * 0.7)
		temps += ecart
		peindre()
		if (temps > duree) hote.dataset.cire = 'prise'
		if (temps < duree + REFROIDIR || chaleur > 0) image = requestAnimationFrame(boucle)
	}
	const relancer = () => {
		if (image) return
		vue = performance.now()
		image = requestAnimationFrame(boucle)
	}

	// La souris passe : la cire ramollit sous elle, puis reprend.
	const rechauffer = (e: PointerEvent) => {
		if (e.pointerType !== 'mouse' || !vivant) return
		const r = toile.getBoundingClientRect()
		if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return
		souris = [(e.clientX - r.left) * d, (e.clientY - r.top) * d]
		chaleur = Math.min(1, chaleur + 0.12)
		relancer()
	}
	const defaire = () => {
		demande++
		cancelAnimationFrame(image)
		image = 0
		mesure.disconnect()
		relecture.disconnect()
		window.removeEventListener('pointermove', rechauffer)
		toile.remove()
	}
	const renoncer = () => {
		defaire()
		hote.dataset.cire = 'encre'
	}
	/** Pose la cire : coulante, ou déjà froide. */
	const poser = async (coulante: boolean) => {
		const la = demande + 1
		const pret = await preparer()
		if (la !== demande) return
		if (!pret) return renoncer()
		temps = coulante ? 0 : FROIDE
		peindre()
		hote.append(toile)
		hote.dataset.cire = coulante ? 'coule' : 'prise'
		if (coulante) relancer()
	}
	/** L'écran ou le texte change (aperçu de l'administration) : à l'encre, le temps de mouler le nouveau, déjà froid. */
	const remouler = () => {
		if (Math.abs(titre.offsetWidth - largeur) < 1 && titre.textContent === texte) return
		cancelAnimationFrame(image)
		image = 0
		toile.remove()
		hote.dataset.cire = 'encre'
		poser(false).catch(renoncer)
	}
	const mesure = new ResizeObserver(remouler)
	const relecture = new MutationObserver(remouler)
	window.addEventListener('pointermove', rechauffer, { passive: true })
	toile.addEventListener('webglcontextlost', renoncer)
	poser(vivant && coulee).catch(renoncer)
	mesure.observe(titre)
	relecture.observe(titre, { characterData: true, childList: true, subtree: true })
	return () => {
		toile.removeEventListener('webglcontextlost', renoncer)
		defaire()
		gl.getExtension('WEBGL_lose_context')?.loseContext()
	}
}
