"""Prépare les images de la carte (accueil v2) à partir de la vidéo d'origine.

  - dessin.webp    le dessin terminé, débarrassé des pas et de la compression : l'encre seule, en gris (blanc : papier) ;
                   la taverne, floue dans la vidéo, y est remplacée par sa version repassée à la plume (assets-dev/carte) ;
  - parchemin.webp le parchemin vierge, recalé sur le cadrage de la vidéo ;
  - papier.webp    le papier clair des feuilles dépliées, tiré de la texture du site ;
  - relief.webp    quand l'encre atteint chaque point (rouge), hauteur des reliefs (vert), silhouette pleine (bleu).

Usage : python3 scripts/carte/generer.py <video.mp4>   (numpy, Pillow, ffmpeg)
La vidéo n'est plus servie par le site ; elle reste dans assets-dev/.
"""
import math
import subprocess
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

RACINE = Path(__file__).resolve().parents[2]
SORTIE = RACINE / 'public/assets/v2'
W, H = 1520, 784
DEMI = (W // 2, H // 2)
FPS = 12
FIN_POUSSE = 8.2  # secondes : la forêt est complète
TAVERNE = (692, 600, 84, 88)  # centre et demi-axes, en pixels de la vidéo
# Contour de la taverne dans le papier nu, et carré qu'occupe le dessin repassé (coin, côté), en pixels de la vidéo.
CONTOUR = [(598, 676), (600, 640), (620, 596), (640, 566), (676, 534), (688, 512), (706, 528), (726, 510), (742, 536), (756, 566), (782, 594), (784, 650), (752, 678), (704, 692), (650, 684)]
REPASSEE = (592, 500, 200)
# Les deux portes, en pixels du dessin repassé : assombries, comme sur l'original.
PORTES = [[(542, 1215), (542, 1140), (562, 1112), (585, 1115), (598, 1140), (598, 1215)], [(1012, 1225), (1012, 1130), (1040, 1065), (1065, 1065), (1095, 1105), (1095, 1180)]]
MONTS = [(140, 78, 140, 78), (134, 318, 72, 46), (108, 668, 82, 46), (1490, 590, 88, 72), (1208, 25, 76, 34)]


def flou(a, r):
	im = Image.fromarray(np.clip(a * 255, 0, 255).astype(np.uint8))
	return np.asarray(im.filter(ImageFilter.GaussianBlur(r)), dtype=np.float32) / 255


def lire(chemin, debut, duree, fps, taille, format_):
	cmd = ['ffmpeg', '-v', 'error', '-ss', str(debut), '-t', str(duree), '-i', chemin,
		'-vf', f'fps={fps},scale={taille[0]}:{taille[1]}', '-f', 'rawvideo', '-pix_fmt', format_, '-']
	brut = subprocess.run(cmd, check=True, capture_output=True).stdout
	return np.frombuffer(brut, np.uint8).reshape(-1, taille[1], taille[0])


def dessiner(chemin):
	"""Médiane de la partie fixe : les pas, qui ne font que passer, disparaissent, le grain de compression aussi."""
	gris = np.median(lire(chemin, 10, 19, 3, (W, H), 'gray'), axis=0).astype(np.float32)
	# Le papier varie un peu d'un bord à l'autre : on divise par sa clarté, lue là où rien n'est dessiné.
	im = Image.fromarray(gris.astype(np.uint8))
	nu = (np.asarray(im.filter(ImageFilter.MinFilter(9)), np.float32) > 186).astype(np.float32)
	papier, poids = np.zeros_like(gris), np.zeros_like(gris)
	for r, k in ((30, 1.0), (90, 0.1), (240, 0.01)):
		p = flou(nu, r)
		papier += k * flou(gris / 255 * nu, r) * 255
		poids += k * p
	encre = np.clip(gris / (papier / (poids + 1e-4) + 1e-3), 0, 1)
	grand = Image.fromarray((encre * 255).astype(np.uint8)).resize((W * 2, H * 2), Image.LANCZOS)
	net = np.asarray(grand.filter(ImageFilter.UnsharpMask(radius=2, percent=90, threshold=2)), np.float32) / 255
	# Le fond redevient parfaitement blanc : plus léger, et rien ne salit le papier.
	net = np.clip((net - 0.14) / (0.95 - 0.14), 0, 1)
	return Image.fromarray((net * 255).astype(np.uint8))


def poser_taverne(dessin):
	"""Remplace la taverne par sa version repassée : même contour, au même endroit."""
	plume = Image.open(RACINE / 'assets-dev/carte/taverne.png').convert('L')
	ombre = Image.new('L', plume.size, 0)
	for porte in PORTES:
		ImageDraw.Draw(ombre).polygon(porte, fill=255)
	plume = Image.composite(plume.point(lambda v: int(v * 0.4)), plume, ombre.filter(ImageFilter.GaussianBlur(3)))
	x, y, cote = (v * 2 for v in REPASSEE)
	petite = plume.resize((cote, cote), Image.LANCZOS).filter(ImageFilter.UnsharpMask(1, 60, 0))
	calque = Image.new('L', dessin.size, 255)
	calque.paste(petite, (x, y))
	masque = Image.new('L', dessin.size, 0)
	ImageDraw.Draw(masque).polygon([(a * 2, b * 2) for a, b in CONTOUR], fill=255)
	return Image.composite(calque, dessin, masque.filter(ImageFilter.MaxFilter(13)).filter(ImageFilter.GaussianBlur(3)))


def relever(images):
	vierge, fini = images[0], images[-1]
	densite = np.clip((0.72 - flou(fini, 5)) / 0.2, 0, 1)
	ecart = np.abs(fini - vierge)
	poids = flou(np.clip(ecart * 2, 0, 1), 3) + 1e-3
	naissance = np.ones(vierge.shape, np.float32)
	vu = np.zeros(vierge.shape, bool)
	for i, im in enumerate(images):
		avance = flou(np.clip(np.abs(im - vierge) * 2, 0, 1), 3) / poids
		neuf = (~vu) & (avance > 0.55) & (poids > 0.06)
		naissance[neuf] = min(1, i / FPS / FIN_POUSSE)
		vu |= neuf
	# Comble les zones où l'encre ne change pas, par diffusion depuis les voisines.
	val, pds = naissance * vu, vu.astype(np.float32)
	plein = np.where(vu, naissance, 0)
	reste = ~vu
	for r in (4, 10, 24, 60):
		v, p = flou(val, r), flou(pds, r)
		ok = reste & (p > 0.02)
		plein[ok] = v[ok] / p[ok]
		reste &= ~ok
	plein[reste] = 1
	return densite, np.clip(flou(plein, 2), 0, 1)


def elever(densite):
	"""Hauteur de chaque relief, débordant sur le papier nu : c'est là, et là seulement, que l'image s'étire."""
	im = Image.fromarray((np.clip(flou(densite, 4) * 1.6, 0, 1) * 255).astype(np.uint8))
	foret = np.asarray(im.filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(7)), np.float32) / 255
	y, x = np.mgrid[0:DEMI[1], 0:DEMI[0]] * 2
	haut = foret * 0.5
	for cx, cy, rx, ry, h in [(*TAVERNE, 1.0)] + [(*m, 0.85) for m in MONTS]:
		d = np.sqrt(((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2)
		t = np.clip((1.42 - d) / 0.42, 0, 1)
		t = t * t * (3 - 2 * t)
		haut = haut * (1 - t) + h * t
	return haut


def silhouetter(dessin):
	"""Forme pleine des arbres, des monts et de la taverne, sans les petits traits du sol : elle porte l'ombre."""
	a = dessin.resize(DEMI, Image.BILINEAR).point(lambda v: 255 if v < 214 else 0)
	a = a.filter(ImageFilter.MaxFilter(7)).filter(ImageFilter.MinFilter(17)).filter(ImageFilter.MaxFilter(11))
	return np.asarray(a.filter(ImageFilter.GaussianBlur(2.5)), np.float32) / 255


def recaler(vierge_petit):
	"""Trouve l'échelle et le décalage qui posent background.webp (plus fin) sur la première image de la vidéo."""
	src = Image.open(RACINE / 'assets-dev/carte/elements/background.webp').convert('RGB')
	pw, ph = 380, 196
	cible = np.asarray(Image.fromarray((vierge_petit * 255).astype(np.uint8)).resize((pw, ph)), np.float32)
	cible = cible - np.asarray(Image.fromarray(cible.astype(np.uint8)).filter(ImageFilter.GaussianBlur(8)), np.float32)
	gris = src.convert('L')
	score, meilleur = -1, None

	def essai(sx, sy, tx, ty):
		im = gris.transform((pw, ph), Image.AFFINE, (sx, 0, tx, 0, sy, ty), Image.BILINEAR)
		a = np.asarray(im, np.float32)
		a = a - np.asarray(im.filter(ImageFilter.GaussianBlur(8)), np.float32)
		m = np.s_[12:-12, 24:-24]
		return float((a[m] * cible[m]).sum() / math.sqrt((a[m] ** 2).sum() * (cible[m] ** 2).sum() + 1e-6))

	base = 2106 / pw
	pas = [(0.02, 12), (0.006, 4), (0.002, 1.5)]
	centre = (base * 1.045, 1151 / ph * 1.0, -60.0, 0.0)
	for tour, (ps, pt) in enumerate(pas):
		n = 5 if tour == 0 else 3
		for _ in range(3 if tour else 2):
			for k in range(4):
				p = ps * base if k < 2 else pt
				for d in range(-n * 2, n * 2 + 1):
					c = list(centre)
					c[k] += d * p
					if k < 2:  # l'échelle tourne autour du centre de l'image
						c[k + 2] -= d * p * (pw if k == 0 else ph) / 2
					s = essai(*c)
					if s > score:
						score, meilleur = s, tuple(c)
				centre = meilleur
	print('recalage', round(score, 3), [round(v, 3) for v in meilleur])
	sx, sy, tx, ty = meilleur
	LW, LH = 2048, 1056
	return src.transform((LW, LH), Image.AFFINE, (sx * pw / LW, 0, tx, 0, sy * ph / LH, ty), Image.BICUBIC), score


def combler(fond, video):
	"""Le dessin fin est un peu moins large que la vidéo : ses marges viennent de la première image."""
	cmd = ['ffmpeg', '-v', 'error', '-i', video, '-frames:v', '1', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-']
	im = Image.frombytes('RGB', (W, H), subprocess.run(cmd, check=True, capture_output=True).stdout)
	im = np.asarray(im.resize(fond.size, Image.BICUBIC), np.float32)
	f = np.asarray(fond, np.float32)
	valide = Image.fromarray(((f.sum(2) > 60) * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(41)).filter(ImageFilter.GaussianBlur(9))
	m = (np.asarray(valide, np.float32) / 255)[..., None]
	return Image.fromarray((f * m + im * (1 - m)).astype(np.uint8))


def eclaircir():
	"""Garde le grain et les taches de bg_texture.webp autour d'un ton clair, sur lequel le texte se lit."""
	a = np.asarray(Image.open(RACINE / 'public/assets/images/bg_texture.webp').convert('RGB'), np.float32)
	large = np.dstack([np.asarray(Image.fromarray(a[..., k].astype(np.uint8)).filter(ImageFilter.GaussianBlur(40)), np.float32) for k in range(3)])
	ton = np.array([250, 240, 219], np.float32)
	return Image.fromarray(np.clip(ton + (large - large.mean((0, 1))) * 0.3 + (a - large) * 0.55, 0, 255).astype(np.uint8))


if __name__ == '__main__':
	SORTIE.mkdir(parents=True, exist_ok=True)
	video = sys.argv[1]
	images = lire(video, 0, 10, FPS, DEMI, 'gray').astype(np.float32) / 255
	densite, naissance = relever(images)
	dessin = poser_taverne(dessiner(video))
	if len(sys.argv) > 2:
		dessin.save(Path(sys.argv[2]) / 'dessin.png')
	dessin.save(SORTIE / 'dessin.webp', quality=42, method=6)
	relief = Image.fromarray((np.dstack([naissance, elever(densite), silhouetter(dessin)]) * 255).astype(np.uint8))
	relief.resize((760, 392), Image.BILINEAR).save(SORTIE / 'relief.webp', quality=84, method=6)
	fond, _ = recaler(images[0])
	combler(fond, video).save(SORTIE / 'parchemin.webp', quality=78, method=6)
	eclaircir().save(SORTIE / 'papier.webp', quality=70, method=6)
	for f in sorted(SORTIE.iterdir()):
		if f.is_file():
			print(f.name, f.stat().st_size)
