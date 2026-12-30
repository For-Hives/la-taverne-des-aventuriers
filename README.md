# La Taverne des Aventuriers

Le site du bar à jeux nantais, et l'administration qui va avec : une carte dessinée à la plume qui reste la même d'une page à l'autre, et dont chaque page est un lieu.

- **Site** : Next.js 16 (App Router), React 19, CSS sans bibliothèque (`src/app/styles`), three.js et Theatre.js pour la carte (`src/experience`).
- **Administration** (`/admin`) : Payload 3 dans la même application, avec un accueil fait pour les gestes de tous les jours (`src/components/admin`).
- **Données** : PostgreSQL. Les images vont sur Cloudflare R2 en production, dans `medias/` en local.
- **Outils** : bun, Biome, Playwright.

## Démarrer

```bash
bun install
docker run -d --name taverne-dev-db -e POSTGRES_HOST_AUTH_METHOD=trust -p 127.0.0.1:5543:5432 postgres:18.6
docker exec taverne-dev-db createdb -U postgres taverne
DATABASE_URI=postgres://postgres@127.0.0.1:5543/taverne bun scripts/migrer.ts   # tables et contenu du bar
bun run dev                                                                     # http://localhost:3310
```

La première visite de `/admin` propose de créer le premier compte. Les variables possibles sont dans [.env.example](.env.example) ; aucune n'est obligatoire en local.

## Où trouver quoi

| Dossier | Contenu |
| --- | --- |
| `src/app/(site)` | les pages |
| `src/app/(entree)`, `src/proxy.ts` | la page du mot de passe, et la porte |
| `src/lib` | lecture de l'admin (`cms.ts`), agenda, horaires, textes, référencement |
| `src/payload` | les fiches, les pages modifiables, les raccourcis, les migrations |
| `src/components/admin` | l'accueil de l'admin et ses écrans |
| `scripts/migrer.ts` | lancé avant chaque construction : migrations, puis contenu si la base est vide |
| `scripts/migration` | la reprise de l'ancien site (PocketBase → PostgreSQL et R2) |
| `scripts/carte` | la fabrication des dessins de la carte |

## Changer un champ de l'admin

1. Modifier `src/payload`.
2. `bun run migration <nom>`, `bun run payload:types`, et `bun run payload:importmap` si un composant change.
3. Valider les fichiers produits. La CI refuse un schéma sans sa migration.

Une migration reste **additive** : pendant un déploiement, l'ancienne version sert encore le site.

## Tests

```bash
bun run test               # unitaires : dates, horaires, textes, porte
bun run test:integration   # migrations, contenu, droits et raccourcis, sur une base jetable
bun run build:app && bun run test:e2e   # chaque page et les gestes de l'admin, dans un navigateur
bun run test:tout          # tout, dans l'ordre
```

Les bases de test s'appellent `taverne_*`, sur le Postgres local (`BASE_ESSAI` pour en changer), et sont effacées à chaque passage.

## Mise en ligne

Coolify construit le [Dockerfile](Dockerfile). `bun run build` **écrit dans la base de `DATABASE_URI`** : ne jamais construire en local avec celle de production.

- Fermé par défaut : `SITE_PASSWORD` est demandé partout, admin compris, et les robots sont refusés. Sans mot de passe, le site répond 503.
- `ADRESSE_PROVISOIRE` : l'adresse où le site attend son ouverture (`https://ltda.andy-cinquin.fr`). Sans elle, l'admin refuse les enregistrements venus de cette adresse.
- Le premier compte de l'admin se crée sur `/admin` avant l'ouverture : après, la création sans être connecté est refusée.
- Le jour de l'ouverture : `SITE_OUVERT=1`, et rien d'autre. Le mot de passe du site disparaît, l'indexation et la mesure d'audience s'allument.
- Images : `bun scripts/migration/images.ts`, une fois, vers le bucket. Les quatre variables `S3_*` sont obligatoires en production : s'il en manque une, `/api/health` répond 503 et la nouvelle version ne remplace pas l'ancienne. `IMAGES_LOCALES=1` garde les images sur le disque (les tests).
- Sauvegarde : la base se sauvegarde chaque nuit depuis Coolify (Postgres → Backups) vers R2. L'historique de l'admin rattrape une erreur, pas une base perdue.
- Restauration : Coolify sauvegarde au format `pg_dump -Fc`. Toujours dans une base **neuve**, qu'on regarde avant d'y brancher le site : `createdb taverne_retour`, puis `pg_restore --no-owner --exit-on-error -d taverne_retour <fichier>`, puis changer `DATABASE_URI` et redéployer.
