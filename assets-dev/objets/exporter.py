"""Compose les scènes et exporte les objets : python3 -I exporter.py <objets détourés> <public/assets/objets> <catalogue>"""
import sys, os
import numpy as np
from PIL import Image
S,P,C=sys.argv[1:4]
lire=lambda n:Image.open(f'{S}/{n}.png').convert('RGBA')
def reduire(im,l):
    return im.convert('RGBa').resize((round(l),max(1,round(im.height*l/im.width))),Image.LANCZOS).convert('RGBA')
# meuble : centre de son plateau, en fraction de sa taille
PLATEAU={'gueridon':(.5,.27),'table-longue':(.5,.3),'fut':(.5,.215),'socle':(.5,.23),'malle':(.52,.22),'souche':(.51,.2),'caisses':(.46,.12),'bibliotheque':(.5,.16)}
def scene(meuble,*choses):
    b=lire(meuble); haut=260
    t=Image.new('RGBA',(b.width+120,b.height+haut)); t.alpha_composite(b,(60,haut))
    for nom,large,dx,dy in choses:
        o=reduire(lire(nom),large*b.width)
        cx,cy=PLATEAU[meuble]
        x=60+(cx+dx)*b.width-o.width/2; y=haut+(cy+dy)*b.height-o.height
        t.alpha_composite(o,(round(x),round(y)))
    return t.crop(t.getchannel('A').point(lambda v:255*(v>20)).getbbox())
SCENES={
'table-ilots':(88,scene('gueridon',('ilots',.74,0,.04))),
'table-cartes':(112,scene('gueridon',('chateau-cartes',.42,.02,.07))),
'table-potions':(108,scene('gueridon',('potions',.46,-.02,.07))),
'table-planche':(80,scene('gueridon',('planche',.66,0,.03))),
'table-meeples':(82,scene('gueridon',('meeples',.7,0,.04))),
'fut-echecs':(98,scene('fut',('echecs',.86,0,.05))),
'fut-chope':(112,scene('fut',('chope',.42,.02,.05))),
'fut-des':(92,scene('fut',('des',.72,0,.03))),
'fut-bouteille':(124,scene('fut',('bouteille',.3,.05,.05))),
'socle-d20':(116,scene('socle',('d20',.56,.01,.06))),
'socle-anneau':(98,scene('socle',('anneau',.62,.02,.03))),
'socle-boule':(124,scene('socle',('boule',.48,.01,.07))),
'socle-grimoire':(116,scene('socle',('grimoire',.76,0,.04))),
'malle-casque':(92,scene('malle',('casque',.4,-.02,.05))),
'malle-lampe':(90,scene('malle',('lampe',.42,-.02,.04))),
'malle-lunettes':(78,scene('malle',('lunettes',.52,-.02,.06))),
'souche-chapeau':(94,scene('souche',('chapeau',.44,-.01,.05))),
'caisses-manette':(98,scene('caisses',('manette',.44,0,.06))),
'caisses-cartouches':(116,scene('caisses',('cartouches',.36,0,.06))),
'livres-sablier':(112,scene('bibliotheque',('sablier',.18,-.18,.05),('cartes',.32,.16,.08))),
'livres-chouette':(122,scene('bibliotheque',('chouette',.34,-.04,.08))),
'banc-plume':(84,scene('table-longue',('plume',.26,-.14,.05),('tresor',.36,.16,.12))),
'banc-paravent':(88,scene('table-longue',('paravent',.4,-.1,.1),('des',.2,.25,.12))),
'banc-figurines':(86,scene('table-longue',('figurines',.42,0,.11))),
}
# les chauves-souris volent : leur ombre au sol, prise au monstre flottant
bat=lire('chauves-souris'); om=lire('oeil'); om=om.crop((0,round(om.height*.915),om.width,om.height))
t=Image.new('RGBA',(bat.width,bat.height+110)); t.alpha_composite(bat); t.alpha_composite(reduire(om,170),(70,bat.height+60))
SCENES['chauves-souris']=(92,t.crop(t.getbbox()))
# seuls : hauteur à l'écran, à l'échelle d'une armure de 150 px
SEULS={'araignee':(46,'pend','coin'),'armure':(150,'',''),'baton':(122,'luit',''),'boites':(58,'',''),'borne':(134,'luit',''),'bouclier':(92,'','fond'),
'boulet':(40,'',''),'bourse':(54,'',''),'caisse':(72,'',''),'champignons':(72,'',''),'champi':(74,'marche',''),'chat-noir':(66,'respire',''),
'chat-tabouret':(78,'respire',''),'chaudron':(92,'luit',''),'coeur':(74,'flotte',''),'coffre':(82,'luit',''),'cranes':(70,'luit',''),'cristaux':(94,'luit',''),
'cube':(104,'respire',''),'dragon':(84,'respire',''),'epee-pixel':(98,'',''),'excalibur':(108,'luit',''),'fantome':(92,'flotte',''),'gargouille':(100,'respire',''),
'gobelin':(98,'marche',''),'grenouille':(64,'respire',''),'kobold':(108,'marche',''),'lanterne':(64,'luit',''),'mimic':(84,'respire',''),'oeil':(104,'flotte',''),
'oeuf':(72,'respire',''),'rat':(52,'fuit',''),'rat-court':(34,'fuit',''),'rats':(50,'fuit',''),'runes':(106,'',''),'slime':(62,'respire',''),
'souris-chope':(48,'respire',''),'squelette':(82,'',''),'squelette-cartes':(92,'',''),'tele':(92,'luit',''),'tonneau':(84,'',''),'tonneaux':(112,'',''),'torche':(64,'luit','mur')}
VIE={'table-potions':'luit','fut-bouteille':'luit','socle-boule':'luit','socle-grimoire':'luit','malle-lampe':'luit','livres-chouette':'respire','chauves-souris':'vole','socle-anneau':'luit'}
tout={n:(h,VIE.get(n,''),'',im) for n,(h,im) in SCENES.items()}
tout|={n:(h,v,p,lire(n)) for n,(h,v,p) in SEULS.items()}
for f in os.listdir(P): os.remove(f'{P}/{f}')
l=[]
for n,(h,v,p,im) in sorted(tout.items()):
    H=min(im.height,round(h*2.3)); im=im.convert('RGBa').resize((round(im.width*H/im.height),H),Image.LANCZOS).convert('RGBA')
    im.save(f'{P}/{n}.webp',quality=80,alpha_quality=90,method=6)
    x=f"h: {h}, l: {round(im.width*h/im.height)}"+(f", place: '{p}'" if p else '')+(f", vie: '{v}'" if v else '')
    l.append(f"\t{n if n.isidentifier() else repr(n)}: {{ {x} }},")
open(C,'w').write('\n'.join(l))
