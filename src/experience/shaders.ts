/**
 * La carte reste une image à plat, vue du dessus. Le relief est simulé : plus un dessin est « haut » (relief.webp), plus
 * il glisse par rapport au papier quand la vue se déplace, comme un décor découpé posé quelques centimètres au-dessus.
 */
export const COMMUN = /* glsl */ `
#define ZONES 6
#define OBJETS 5
uniform vec2 uEcran, uCentre, uOeil; // taille en px CSS ; point de la carte au centre ; décalage du regard en px CSS
uniform float uEchelle; // px CSS par pixel de carte
uniform vec4 uZones[ZONES]; // blocs de texte à l'écran : centre, demi-taille
const vec2 CARTE = vec2(1520., 2720.); // la carte d'origine (784 px de haut), puis sa suite vers le sud
const float NORD = 784., JOINT = 684.; // les 14 px qui suivent JOINT sont les mêmes dans les deux images
const vec3 ENCRE = vec3(.243, .149, .102);

float hash(vec2 p) {
	vec3 q = fract(vec3(p.xyx) * .1031);
	q += dot(q, q.yzx + 33.33);
	return fract((q.x + q.y) * q.z);
}
float bruit(vec2 p) {
	vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
	return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + 1.), f.x), f.y);
}
float nuage(vec2 p) { return bruit(p) * .55 + bruit(p * 2.3 + 7.) * .28 + bruit(p * 5.1 + 19.) * .17; }

/** 1 là où un texte est posé : l'encre s'en retire, avec un bord irrégulier attaché à la carte, toujours hors du bloc. */
float vierge(vec2 ecran, vec2 carte) {
	float d = 1e4, large = min(120., min(uEcran.x * .13, uEcran.y * .15));
	for (int i = 0; i < ZONES; i++) {
		if (uZones[i].z <= 0.) continue;
		float rond = min(90., min(uZones[i].z, uZones[i].w) * .7);
		vec2 q = abs(ecran - uZones[i].xy) - uZones[i].zw - large * .3 + rond;
		d = min(d, length(max(q, 0.)) + min(max(q.x, q.y), 0.) - rond);
	}
	float onde = bruit(carte / 58. + 3.) * .62 + bruit(carte / 21.) * .38 - .84;
	return 1. - smoothstep(0., large * .7, d + onde * large * 1.4);
}
`

export const PLEIN_VERTEX = /* glsl */ `
varying vec2 vEcran;
void main() {
	vEcran = vec2(position.x * .5 + .5, .5 - position.y * .5) * uEcran;
	gl_Position = vec4(position.xy, 0., 1.);
}`

export const CARTE_FRAGMENT = /* glsl */ `
uniform sampler2D uDessin, uParchemin, uRelief, uSuite, uReliefSuite;
uniform sampler2D uMatiere;
uniform float uEncre, uCalme, uSuiteLa, uFermete, uFront, uArrivee, uPli;
const vec2 RETOUR = vec2(69., 1694.); // de la taverne de départ à celle de l'arrivée
// Ceux qui attendent devant la porte : centre et demi-taille.
const vec4 HOTES[3] = vec4[3](vec4(786., 2401., 33., 30.), vec4(906., 2386., 29., 28.), vec4(664., 2399., 55., 48.));
// Les objets de la carte, entiers ou absents (OBJETS dans carte.ts) : centre et demi-taille, puis présence.
uniform vec4 uObjets[OBJETS];
uniform float uPresents[OBJETS];
uniform float uHotes; // 1 si rien ne recouvre ceux qui attendent devant la taverne
uniform vec2 uTavernes; // celle du départ, celle de l'arrivée : 1 si rien ne la recouvre
varying vec2 vEcran;
vec2 uvNord(vec2 m) { return vec2(m.x / CARTE.x, 1. - m.y / NORD); }
vec2 uvSud(vec2 m) { return vec2(m.x / CARTE.x, 1. - (m.y - JOINT) / (CARTE.y - JOINT)); }
float passage(vec2 m) { return smoothstep(JOINT + 3., JOINT + 11., m.y); }
/** Encre du dessin au point m, à la finesse voulue (niveau de mipmap ajouté). */
float dessin(vec2 m, float flou) {
	float p = passage(m);
	// Les deux lectures sont faites partout : sous condition, les niveaux de détail seraient faux au raccord.
	float n = texture2D(uDessin, uvNord(m), flou).r, s = texture2D(uSuite, uvSud(m), flou).r;
	return 1. - mix(n, mix(1., s, uSuiteLa), p);
}
vec3 relief(vec2 m) {
	vec3 n = texture2D(uRelief, uvNord(m)).rgb, s = texture2D(uReliefSuite, uvSud(m)).rgb * uSuiteLa;
	// La forêt du sud s'encre en dernier, en s'éloignant de la taverne.
	s.r = .62 + clamp((m.y - JOINT) / 420., 0., 1.) * .3;
	return mix(n, s, smoothstep(JOINT - 24., JOINT + 40., m.y));
}
float hauteur(vec2 m) { return relief(clamp(m, vec2(2.), CARTE - 2.)).g; }
void main() {
	// On cherche quel point du dessin, une fois soulevé, arrive sous ce pixel.
	vec2 plat = vEcran - uEcran * .5;
	vec2 q = plat;
	float h = 0.;
	for (int i = 0; i < 5; i++) {
		h = mix(h, hauteur(uCentre + q / uEchelle), i == 0 ? 1. : .75);
		q = (plat - uOeil * h) / (1. + .055 * h);
	}
	vec2 m = uCentre + q / uEchelle, sol = uCentre + plat / uEchelle;

	vec2 bords = min(m, CARTE - m);
	float dedans = smoothstep(4., 74., min(bords.x, bords.y) + (nuage(m / 26.) - .5) * 60.);
	float libre = 1. - vierge(vEcran, sol);
	float naissance = relief(m).r;
	float seche = smoothstep(0., .16, uEncre * 1.24 - naissance - (nuage(m / 19.) - .5) * .12);
	// Au sud, la carte s'encre à mesure qu'on y descend.
	float atteint = smoothstep(0., 1., (uFront - m.y + (nuage(m / 34.) - .5) * 190.) / 80.);
	seche *= mix(1., atteint, smoothstep(NORD - 60., NORD + 60., m.y));
	// La taverne de l'arrivée reste absente jusqu'aux derniers pas, puis se dessine dans l'ordre de la première.
	float seuil = 1. - smoothstep(.92, 1.04, length((m - RETOUR - vec2(692., 598.)) / vec2(108., 100.)));
	float tour = clamp((texture2D(uRelief, uvNord(m - RETOUR)).r - .04) / .22, 0., 1.);
	float bati = smoothstep(0., .2, uArrivee * 1.3 - tour - (nuage(m / 19.) - .5) * .16);
	seche *= mix(1., bati, seuil);
	for (int i = 0; i < 3; i++) {
		float hote = 1. - smoothstep(.9, 1., length((m - HOTES[i].xy) / HOTES[i].zw));
		float venu = smoothstep(0., .3, uArrivee - 1. - .34 * float(i) - (nuage(m / 13.) - .5) * .3);
		seche *= mix(1., venu * uHotes, hote);
		libre = max(libre, hote * venu * uHotes); // les liens du pied, juste au-dessous, ne les effacent pas
	}
	for (int i = 0; i < OBJETS; i++) {
		vec2 e = pow(abs(m - uObjets[i].xy) / uObjets[i].zw, vec2(4.));
		libre = mix(libre, uPresents[i], 1. - smoothstep(.8, 1.15, e.x + e.y));
	}
	// Une taverne qu'aucun texte ne touche reste entière : le blanc qui entoure un titre ne lui prend pas une cheminée.
	float depart = 1. - smoothstep(.98, 1.12, length((m - vec2(692., 598.)) / vec2(116., 106.)));
	libre = max(libre, max(depart * uTavernes.x, seuil * uTavernes.y));
	float presence = dedans * libre * seche;

	// Le trait est raffermi quand il est agrandi : il garde la netteté d'une plume.
	float brut = dessin(m, 0.), doux = dessin(m, 2.2);
	float trait = clamp(brut + (brut - doux) * .45, 0., 1.);
	trait = clamp((trait - .5) * uFermete + .5 - (uFermete - 1.) * .1, 0., 1.);
	// Là où l'encre s'arrête, le lavis part d'abord et les traits les plus appuyés restent en dernier.
	trait *= smoothstep(0., .42, presence * 1.42 - (1. - trait) * .42);

	float fibre = nuage(sol / 210.) - .5, grain = hash(floor(vEcran * 1.5) + 3.) - .5;
	vec3 papier = vec3(.882, .776, .596) * (1. + fibre * .075 + grain * .022);
	// Fibres et taches du parchemin du site.
	vec3 matiere = texture2D(uMatiere, sol / vec2(1180., 873.)).rgb;
	papier *= mix(vec3(1.), matiere / vec3(.835, .745, .575), .62);
	// Avant l'encre, le parchemin d'origine : sa trace pâle annonce le dessin.
	vec3 ancien = texture2D(uParchemin, uvNord(m)).rgb;
	// Pas sous la taverne : le parchemin y garde des bouts de trait qui passeraient pour une tache.
	float net = smoothstep(.75, 1.25, length((m - vec2(692., 596.)) / vec2(150., 122.)));
	papier = mix(papier, ancien, net * dedans * libre * (1. - seche) * (1. - smoothstep(NORD - 90., NORD - 20., m.y)));

	// Ombre portée sur le papier, au sud-est des silhouettes ; elle s'écarte un peu quand le regard se décale.
	float ombre = relief(sol - vec2(3.5, 2.5) + uOeil * .12).b * presence;
	papier *= 1. - ombre * (1. - uCalme * .5) * vec3(.075, .1, .13);
	// À l'ouverture, la feuille garde la marque de ses plis : une arête usée et une ombre inégale, qui s'effacent.
	vec2 pans = vec2(uEcran.x > uEcran.y ? 4. : 2., 2.), f = fract(vEcran / uEcran * pans);
	vec2 arete = min(f, 1. - f) * uEcran / pans;
	float usure = .35 + .9 * nuage(sol / 90.);
	vec2 marque = exp(-arete / 46.) * .13 + (1. - smoothstep(0., 2.2, arete)) * .13;
	papier *= 1. - uPli * usure * (marque.x + marque.y);
	float encre = trait * (1. - uCalme * .52);
	gl_FragColor = vec4(mix(papier, ENCRE, encre), 1.);
}`

export const PAS_VERTEX = /* glsl */ `
attribute vec4 aPas; // x, y, angle, rang
uniform float uPas;
varying vec2 vUv, vEcran, vCarte; varying float vForce, vCote;
void main() {
	float c = cos(aPas.z), s = sin(aPas.z);
	vec2 p = position.xy * vec2(9.5, 19.);
	vCarte = aPas.xy + vec2(p.x * c - p.y * s, p.x * s + p.y * c);
	vEcran = (vCarte - uCentre) * uEchelle + uEcran * .5;
	vUv = position.xy;
	vCote = mod(aPas.w, 2.) < .5 ? 1. : -1.;
	float age = uPas - aPas.w;
	vForce = smoothstep(0., 1.2, age) * mix(.38, 1., exp(-max(age - 3., 0.) * .3));
	gl_Position = vec4(vEcran.x / uEcran.x * 2. - 1., 1. - vEcran.y / uEcran.y * 2., 0., 1.);
}`

export const PAS_FRAGMENT = /* glsl */ `
varying vec2 vUv, vEcran, vCarte; varying float vForce, vCote;
float ovale(vec2 p, vec2 r) { return length(p / r) - 1.; }
void main() {
	vec2 p = vUv * vec2(vCote, 1.);
	float d = min(ovale(p - vec2(.02, -.15), vec2(.34, .31)), ovale(p - vec2(-.03, .33), vec2(.25, .15)));
	d += (bruit(vCarte * .55) - .5) * .3;
	float a = smoothstep(fwidth(d), -fwidth(d), d) * vForce * (1. - vierge(vEcran, vCarte));
	if (a < .02) discard;
	gl_FragColor = vec4(ENCRE, a * .9);
}`
