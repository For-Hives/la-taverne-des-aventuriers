"""Découpe les planches d'objets : un fichier par objet, voile de fond ôté."""
import sys, os
import numpy as np
from PIL import Image, ImageFilter
NOMS={
'p1-cave':'tonneau tonneaux chope caisse planche chat-tabouret lanterne chaudron bourse souris-chope table bouteille',
'p2-donjon':'squelette armure bouclier mimic coffre cranes boulet rat rat-court araignee torche casque',
'p3-magie':'potions boule grimoire chapeau baton runes champignons cristaux oeuf chouette plume lampe',
'p4-jeux':'d20 des ilots echecs cartes meeples sablier paravent figurines boites chateau-cartes tresor',
'p5-pop':'borne-0 manette tele epee-pixel coeur slime bombe excalibur anneau lunettes fantome cartouches',
'p7-meubles':'gueridon table-longue fut socle malle souche caisses bibliotheque',
'p6-monstres':'gobelin dragon squelette-cartes oeil cube grenouille champi chauves-souris gargouille kobold chat-noir rats'}
os.makedirs('sortie',exist_ok=True)
def composantes(m):
    lab=np.zeros(m.shape,int);n=0
    ys,xs=np.nonzero(m)
    for y,x in zip(ys,xs):
        if lab[y,x]: continue
        n+=1;pile=[(y,x)];lab[y,x]=n
        while pile:
            a,b=pile.pop()
            for c,d in((a+1,b),(a-1,b),(a,b+1),(a,b-1)):
                if 0<=c<m.shape[0] and 0<=d<m.shape[1] and m[c,d] and not lab[c,d]:
                    lab[c,d]=n;pile.append((c,d))
    return lab,n
for p,noms in NOMS.items():
    noms=noms.split()
    im=Image.open(p+'.webp').convert('RGBA');a=np.asarray(im).astype(float)
    al=a[...,3]/255
    bas=.34 if p in('p1-cave','p7-meubles') else .12
    al=np.clip((al-bas)/(.92-bas),0,1)
    a[...,3]=al*255
    im=Image.fromarray(a.astype('uint8'),'RGBA')
    e=4
    petit=np.asarray(Image.fromarray(((al>(.55 if p=='p1-cave' else .25))*255).astype('uint8')).resize((im.width//e,im.height//e),Image.BOX))>40
    lab,n=composantes(petit)
    # chaque morceau va à l'objet (gros morceau) dont la case le contient
    boites={}
    H,W=petit.shape
    aire=np.bincount(lab.ravel(),minlength=n+1)
    centre={}
    for k in range(1,n+1):
        ys,xs=np.nonzero(lab==k)
        if len(ys)<3: continue
        cy,cx=(ys.min()+ys.max())/2,(xs.min()+xs.max())/2
        R=len(noms)//4
        case=min(R-1,int(cy/(H/R)))*4+min(3,int(cx/(W/4)))
        boites.setdefault(case,[]).append((k,aire[k]))
    for case,ks in sorted(boites.items()):
        if noms[case]=='oeil': ks=[max(ks,key=lambda k:k[1])]  # sans le point d'interrogation
        masque=np.isin(lab,[k for k,_ in ks])
        M=np.asarray(Image.fromarray((masque*255).astype('uint8')).filter(ImageFilter.MaxFilter(5)).resize(im.size,Image.NEAREST))>0
        b=np.asarray(im).copy();b[~M]=0
        o=Image.fromarray(b,'RGBA');bb=o.getchannel('A').point(lambda v:255 if v>20 else 0).getbbox();o=o.crop(bb)
        o.save(f'sortie/{noms[case]}.png')
        print(p,noms[case],bb,o.size,len(ks))
# la borne d'arcade a été redessinée seule : sa case est vide dans p5-pop
im=Image.open('borne.webp').convert('RGBA');a=np.asarray(im).astype(float)
a[...,3]=np.clip((a[...,3]/255-.12)/.8,0,1)*255
im=Image.fromarray(a.astype('uint8'),'RGBA')
im.crop(im.getchannel('A').point(lambda v:255 if v>20 else 0).getbbox()).save('sortie/borne.png')
