"""Prolonge la carte vers le sud avec les seuls dessins du site : rien n'est redessiné ni généré.

La suite commence par recopier le bas de la carte, puis pose de grands blocs intacts (combe aux ruines, mont),
chacun une seule fois, et des dessins déjà présents ailleurs sur le site (cristaux, dragon, dés, runes, nain, tablée).
Des bosquets comblent le reste, sauf dans les clairières et le long du chemin des pas (src/experience/chemin.json). Tout est posé du nord au sud : un arbre plus proche couvre le pied de ceux
de derrière, comme à la plume. Usage : python3 scripts/carte/composer.py <dossier de dessin.png>
"""
import json
import math
import random
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageOps

RACINE = Path(__file__).resolve().parents[2]
SORTIE = RACINE / 'public/assets/v2'
W, NORD = 1520, 784
DEBUT = 684  # la suite reprend la carte à cette hauteur ; les 100 premiers pixels sont communs aux deux images
FIN = 2720
H = FIN - DEBUT
E = 2  # définition de travail

# Contours tracés dans le papier nu autour de chaque motif, en pixels de la carte.
MOTIFS = {
	'pinede': [(262, 352), (286, 316), (312, 284), (352, 318), (400, 336), (470, 385), (474, 402), (425, 404), (402, 440), (398, 480), (362, 502), (304, 492), (292, 462), (232, 458), (238, 420), (258, 396)],
	'bosquet': [(392, 640), (412, 600), (440, 574), (500, 592), (545, 612), (542, 648), (500, 680), (440, 676), (396, 662)],
	'touffe': [(632, 494), (640, 452), (664, 432), (712, 426), (724, 436), (722, 482), (700, 502), (668, 512)],
	'solitaire': [(792, 408), (800, 372), (820, 354), (836, 372), (832, 402), (812, 414)],
	'duo': [(1062, 726), (1068, 700), (1084, 684), (1104, 700), (1112, 730), (1088, 738)],
	'rocher': [(642, 360), (650, 338), (676, 322), (702, 336), (708, 358), (680, 366)],
	'caillou': [(500, 452), (512, 432), (530, 422), (550, 436), (548, 450), (524, 460)],
	'tertre': [(920, 466), (930, 450), (946, 444), (972, 464), (948, 472)],
	'mont': [(66, 352), (96, 318), (134, 268), (160, 284), (174, 306), (196, 336), (170, 348), (120, 350)],
	'grandmont': [(40, 118), (44, 78), (96, 34), (146, 2), (190, 38), (244, 62), (276, 94), (238, 118), (190, 132), (120, 126), (70, 130)],
	'taverne': [(598, 676), (600, 640), (620, 596), (640, 566), (676, 534), (688, 512), (706, 528), (726, 510), (742, 536), (756, 566), (782, 594), (784, 650), (752, 678), (704, 692), (650, 684)],
}
BLOCS = {
	# La combe aux ruines et la futaie qui la suit.
	'combe': [(1060, 262), (1092, 228), (1160, 194), (1236, 204), (1276, 196), (1330, 214), (1376, 240), (1390, 292), (1352, 330), (1322, 322), (1306, 372), (1302, 420), (1282, 470), (1300, 520), (1280, 552), (1236, 552), (1180, 560), (1160, 590), (1080, 626), (1010, 626), (906, 646), (870, 626), (850, 592), (856, 556), (900, 522), (960, 500), (1000, 476), (1070, 452), (1112, 466), (1110, 430), (1118, 380), (1088, 340), (1080, 296)],
}
# Bords pris en pleine forêt, à couvrir par des arbres.
COUTURES = {'combe': []}
# Herbe rase et sentiers, sans aucun arbre.
SOLS = [(724, 372, 794, 500), (786, 656, 996, 744), (1000, 656, 1060, 700), (556, 380, 630, 425), (410, 492, 520, 566)]
# Dessins du site, avec leur hauteur sur la carte. Faits à la main : leur trait n'est jamais retouché.
SITE = {
	'cristal': ('cristals/rock1', 190), 'cristaux': ('cristals/rock2', 120), 'dragon': ('ContactElements/dragon', 118),
	'de': ('WhoAreWeElement/dice', 62), 'runes': ('ContactElements/runes', 58),
	'nain': ('dwarf', 90), 'tablee': ('ReservationCardIllustration', 84),
}


def chemin(nom):
	"""Points serrés le long d'une des deux variantes du chemin (grand écran, téléphone)."""
	c = json.loads((RACINE / 'src/experience/chemin.json').read_text())
	pts = c['depart'] + c[nom] + c['arrivee']
	return [(a[0] + (b[0] - a[0]) * t / 8, a[1] + (b[1] - a[1]) * t / 8) for a, b in zip(pts, pts[1:]) for t in range(8)]


def boite(trace):
	xs, ys = [p[0] for p in trace], [p[1] for p in trace]
	return min(xs) - 4, min(ys) - 4, max(xs) + 4, max(ys) + 4


def plus_grand(masque):
	"""Ne garde que la forme principale : les brins d'herbe pris dans le contour restent sur place."""
	petit = masque.resize((max(1, masque.width // 4), max(1, masque.height // 4)), Image.BILINEAR).point(lambda v: 255 if v > 90 else 0)
	meilleur, aire = None, 0
	reste = petit.copy()
	while (b := reste.getbbox()) is not None:
		a = np.asarray(reste)
		y = b[1]
		x = int(np.argmax(a[y] == 255))
		essai = reste.copy()
		ImageDraw.floodfill(essai, (x, y), 128)
		forme = essai.point(lambda v: 255 if v == 128 else 0)
		n = int((np.asarray(forme) > 0).sum())
		if n > aire:
			meilleur, aire = forme, n
		reste = essai.point(lambda v: 255 if v == 255 else 0)
	return ImageChops.multiply(masque, meilleur.filter(ImageFilter.MaxFilter(3)).resize(masque.size, Image.BILINEAR).point(lambda v: 255 if v > 40 else 0))


def silhouette(encre, serre):
	"""Forme pleine du motif : tout ce que le papier ne rejoint pas depuis l'extérieur."""
	a = encre.point(lambda v: 255 if v < 150 else 0).filter(ImageFilter.MaxFilter(serre)).filter(ImageFilter.MinFilter(serre - 2))
	a = ImageOps.expand(a, 4, 0)
	ImageDraw.floodfill(a, (0, 0), 128)
	plein = a.point(lambda v: 0 if v == 128 else 255).crop((4, 4, 4 + encre.width, 4 + encre.height))
	return plus_grand(plein).filter(ImageFilter.GaussianBlur(0.8))


def decouper(dessin):
	pieces = {}
	for nom, trace in {**MOTIFS, **BLOCS}.items():
		b = boite(trace)
		morceau = dessin.crop([v * E for v in b])
		masque = Image.new('L', morceau.size, 0)
		ImageDraw.Draw(masque).polygon([((x - b[0]) * E, (y - b[1]) * E) for x, y in trace], fill=255)
		encre = Image.composite(morceau, Image.new('L', morceau.size, 255), masque)
		# Un mont est presque tout en papier : son contour tracé sert de forme.
		forme = masque.filter(ImageFilter.GaussianBlur(3)) if 'mont' in nom else silhouette(encre, 13 if nom in BLOCS else 9)
		pieces[nom] = (Image.composite(encre, Image.new('L', encre.size, 255), forme), forme)
	for nom, (fichier, hauteur) in SITE.items():
		im = Image.open(RACINE / f'assets-dev/carte/elements/{fichier}.webp').convert('RGBA')
		alpha = im.getchannel('A')
		im, alpha = (v.crop(alpha.getbbox()) for v in (im, alpha))
		t = (round(im.width * hauteur * E / im.height), hauteur * E)
		gris = Image.composite(im.convert('L'), Image.new('L', im.size, 255), alpha).resize(t, Image.LANCZOS)
		# Même encre que la carte : noir au plus foncé du trait, blanc sur les aplats.
		a = np.asarray(gris, np.float32)
		bas = np.percentile(a, 4)
		encre = Image.fromarray(np.clip(34 + (a - bas) / (232 - bas) * 221, 0, 255).astype(np.uint8))
		# La tablée a des blancs ouverts : sa forme vient de sa transparence.
		forme = alpha.resize(t, Image.LANCZOS) if nom == 'tablee' else silhouette(encre, 9)
		pieces[nom] = (encre, forme)
	return pieces


class Suite:
	def __init__(self, dessin, pieces):
		self.dessin, self.pieces = dessin, pieces
		self.blocs, self.a_poser, self.reperes = [], [], []
		self.interdit = Image.new('L', (W, FIN), 0)
		self.hasard = random.Random(11)

	def bloc(self, nom, x, y, miroir=False):
		"""Grand morceau, par son coin nord-ouest. Aucun bosquet ne se pose dessus, sauf le long de ses bords coupés."""
		self.blocs.append((y, x, nom, miroir))
		forme = self.pieces[nom][1]
		forme = ImageOps.mirror(forme) if miroir else forme
		petit = forme.resize((forme.width // E, forme.height // E), Image.BILINEAR)
		coeur = Image.new('L', (petit.width + 60, petit.height + 60), 0)
		coeur.paste(petit, (30, 30))
		coeur = coeur.point(lambda v: 255 if v > 120 else 0).filter(ImageFilter.MinFilter(35))
		self.interdit.paste(255, (x - 30, y - 30 + 14), coeur)
		b = boite(BLOCS[nom])
		for x0, y0, x1, y1 in COUTURES[nom]:
			for i in range(n := (y1 - y0) // 22 + 1):
				px = x0 + (x1 - x0) * i / n
				px = b[2] - px if miroir else px - b[0]
				self.poser(self.hasard.choice(['touffe', 'bosquet']), x + px + self.hasard.uniform(-9, 9), y + y0 - b[1] + 34 + i * 22, 1, i % 2 > 0)

	def poser(self, nom, x, y, echelle=1.0, miroir=False):
		"""`x` : milieu du motif ; `y` : son pied, qui décide de ce qui passe devant."""
		self.a_poser.append((y, x, nom, echelle, miroir))

	def repere(self, nom, x, y, echelle=1.0, miroir=False):
		"""Dessin qu'aucun arbre ne doit cacher."""
		self.poser(nom, x, y, echelle, miroir)
		forme = self.pieces[nom][1]
		petit = forme.resize((round(forme.width * echelle / E), round(forme.height * echelle / E)), Image.BILINEAR)
		petit = ImageOps.mirror(petit) if miroir else petit
		self.reperes.append((y, x, nom, petit, (round(x - petit.width / 2), round(y - petit.height))))

	def foret(self, clairieres):
		"""Couvre tout de bosquets, en quinconce irrégulière, hors des clairières, des blocs et du chemin."""
		h = self.hasard
		libre = Image.new('L', (W, FIN + 260), 0)
		d = ImageDraw.Draw(libre)
		# Bords de clairière ondulés, jamais une ellipse nette.
		for cx, cy, rx, ry in clairieres:
			p = [h.uniform(0, 6.28) for _ in range(3)]
			bord = lambda t: 1 + 0.07 * math.sin(3 * t + p[0]) + 0.05 * math.sin(5 * t + p[1]) + 0.03 * math.sin(9 * t + p[2])
			d.polygon([(cx + rx * bord(t) * math.cos(t), cy + ry * bord(t) * math.sin(t)) for t in (i * 0.1 for i in range(63))], fill=255)
		for nom in ('paysage', 'portrait'):
			for i, (x, y) in enumerate(chemin(nom)):
				r = 30 + 9 * math.sin(i * 0.23) + 5 * math.sin(i * 0.61)
				d.ellipse((x - r, y - r * 0.8, x + r, y + r * 0.8), fill=255)
		for _, _, _, forme, coin in self.reperes:
			libre.paste(255, coin, forme)
		formes = {n: self.pieces[n][1].resize((self.pieces[n][1].width // 8, self.pieces[n][1].height // 8), Image.BILINEAR) for n in ('pinede', 'bosquet', 'touffe', 'solitaire')}
		reduit = libre.resize((W // 4, (FIN + 260) // 4), Image.BILINEAR)
		# Par endroits, la forêt s'éclaircit : son poids varie au lieu de former une trame.
		aere = [(h.uniform(0, W), h.uniform(NORD + 120, FIN), h.uniform(70, 170), h.uniform(40, 80)) for _ in range(26)]
		libre_aere = lambda px, py: any(((px - a) / c) ** 2 + ((py - b) / d) ** 2 < 1 for a, b, c, d in aere)
		self.libre = libre
		rang, y = 0, NORD + 12
		while y < FIN + 190:
			x = (rang % 2) * 34 - 60
			while x < W + 70:
				px, py = x + h.uniform(-16, 16), y + h.uniform(-8, 8)
				sur = 0 <= px < W and py < FIN and self.interdit.getpixel((int(px), int(py))) > 0
				for nom in [] if sur else h.sample(['bosquet', 'pinede', 'bosquet', 'touffe'], 4) + ['touffe', 'solitaire']:
					forme = formes[nom]
					# Le haut de la suite est commun aux deux images : aucun arbre ne doit y monter.
					if py - forme.height * 4 < DEBUT + 16:
						continue
					if libre_aere(px, py) and h.random() < 0.55:
						break
					cx, cy = round(px / 4 - forme.width / 2), round(py / 4 - forme.height)
					dessous = reduit.crop((cx, cy, cx + forme.width, cy + forme.height))
					if (np.asarray(ImageChops.multiply(dessous, forme)) > 60).sum() <= 2:
						self.poser(nom, px, py, (0.86 + 0.26 * (0.5 + 0.5 * math.sin(px * 0.011 + 1.3) * math.cos(py * 0.008))) * h.uniform(0.95, 1.05), h.random() < 0.5)
						break
				x += 68
			y += 24
			rang += 1

	def tracer(self):
		page = Image.new('L', (W * E, H * E), 255)
		page.paste(self.dessin.crop((0, DEBUT * E, W * E, NORD * E)), (0, 0))
		haut, plein = Image.new('L', (W, H), 0), Image.new('L', (W, H), 0)

		def noircir(encre, ox, oy):
			z = page.crop((ox, oy, ox + encre.width, oy + encre.height))
			page.paste(ImageChops.multiply(z, encre), (ox, oy))

		def coller(nom, ox, oy, echelle, miroir, force):
			encre, forme = self.pieces[nom]
			if miroir:
				encre, forme = ImageOps.mirror(encre), ImageOps.mirror(forme)
			if echelle != 1:
				t = (round(encre.width * echelle), round(encre.height * echelle))
				encre, forme = encre.resize(t, Image.LANCZOS), forme.resize(t, Image.BILINEAR)
			page.paste(encre, (ox, oy), forme)
			petit = forme.resize((max(1, encre.width // E), max(1, encre.height // E)), Image.BILINEAR)
			coin = (ox // E, oy // E)
			plein.paste(petit, coin, petit)
			haut.paste(petit.point(lambda v: int(v * force)), coin, petit)

		# L'herbe et les sentiers des clairières d'origine, sur tout le papier nu.
		h = random.Random(3)
		for y in range(NORD + 10, FIN, 118):
			for x in range(-40, W, 190):
				if h.random() < 0.8:
					b = h.choice(SOLS)
					sol = self.dessin.crop([v * E for v in b])
					sol = ImageOps.mirror(sol) if h.random() < 0.5 else sol
					noircir(sol, (x + h.randint(-30, 60)) * E, (y - DEBUT + h.randint(-26, 26)) * E)
		for y, x, nom, miroir in sorted(self.blocs):
			coller(nom, x * E, (y - DEBUT) * E, 1, miroir, 0.5)
		for y, x, nom, echelle, miroir in sorted(self.a_poser):
			encre = self.pieces[nom][0]
			force = 1.0 if nom == 'taverne' else 0.85 if 'mont' in nom else 0.5
			coller(nom, round(x * E - encre.width * echelle / 2), round((y - DEBUT) * E - encre.height * echelle), echelle, miroir, force)
		# Loin du chemin, l'encre pâlit : l'œil suit la piste, et les titres pèsent plus que la forêt.
		pres = self.libre.crop((0, DEBUT, W, FIN)).resize((W // 8, H // 8), Image.BILINEAR).filter(ImageFilter.GaussianBlur(13))
		pres = np.asarray(pres.resize(page.size, Image.BICUBIC), np.float32) / 255
		loin = np.clip((np.arange(page.height, dtype=np.float32) / E - 60) / 220, 0, 1)[:, None]
		force = 1 - loin * (1 - np.clip(0.5 + pres * 1.5, 0, 1))
		page = Image.fromarray((255 - (255 - np.asarray(page, np.float32)) * force).astype(np.uint8))
		# Les premières lignes sont exactement celles de la carte : c'est là que le rendu passe d'une image à l'autre.
		page.paste(self.dessin.crop((0, DEBUT * E, W * E, (DEBUT + 14) * E)), (0, 0))
		return page, haut, plein


def composer(dessin):
	s = Suite(dessin, decouper(dessin))
	s.bloc('combe', 980, 1850)
	for nom, x, y, e, m in [
		# 1. La clairière des quêtes : deux dés roulent au bord du chemin.
		('de', 1148, 1150, 1, False), ('de', 1186, 1184, 0.86, True), ('rocher', 700, 850, 1, True),
		# 2. Le mont, et le petit dragon qui le garde.
		('dragon', 1236, 1706, 1, True), ('caillou', 1160, 1722, 1, False),
		# 3. Les cristaux et les pierres à runes, avant la dernière forêt.
		('cristal', 520, 2050, 1, False), ('cristaux', 640, 2076, 1, True), ('runes', 930, 1990, 1, False), ('rocher', 660, 2170, 1, True),
		# 4. L'arrivée : la taverne, que le site n'encre qu'au passage des pas.
		('taverne', 760, 2390, 1, False), ('touffe', 560, 2330, 1, True), ('caillou', 980, 2420, 1, True), 
		# Et ceux qui attendent : le nain sur le seuil, le dragon au bout des pas, la tablée contre le mur.
		('nain', 786, 2430, 0.6, False), ('dragon', 906, 2414, 0.5, False), ('tablee', 664, 2444, 0.94, False),
	]:
		s.repere(nom, x, y, e, m)
	s.poser('grandmont', 1210, 1620, 1.2, True)
	s.poser('mont', 1390, 1612, 1.2, True)
	s.foret([
		(790, 880, 130, 90), (760, 1168, 290, 150), (1165, 1150, 80, 66),
		(330, 1388, 150, 34), (1210, 1500, 210, 112), (1190, 1690, 170, 54), (860, 1450, 180, 60), (600, 2070, 190, 130), (930, 1960, 70, 60), (800, 1880, 150, 60),
		(760, 2360, 330, 150), (760, 2650, 720, 260), (250, 1700, 120, 60), (1330, 2060, 110, 56), (330, 1120, 70, 50),
	])
	return s.tracer()


if __name__ == '__main__':
	dossier = Path(sys.argv[1])
	dessin = Image.open(dossier / 'dessin.png').convert('L').resize((W * E, NORD * E), Image.LANCZOS)
	page, haut, plein = composer(dessin)
	page.save(dossier / 'suite.png')
	if '--essai' in sys.argv:
		sys.exit()
	flou = haut.resize((W // 2, H // 2), Image.BILINEAR).filter(ImageFilter.GaussianBlur(6))
	doux = plein.resize((W // 2, H // 2), Image.BILINEAR).filter(ImageFilter.GaussianBlur(1.6))
	Image.merge('RGB', (Image.new('L', flou.size, 0), flou, doux)).save(SORTIE / 'relief-suite.webp', quality=70, method=6)
	page.resize((W * 3 // 2, H * 3 // 2), Image.LANCZOS).save(SORTIE / 'suite.webp', quality=28, method=6)
	for f in ('suite.webp', 'relief-suite.webp'):
		print(f, (SORTIE / f).stat().st_size)
