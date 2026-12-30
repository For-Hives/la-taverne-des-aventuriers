#!/usr/bin/env bash
# Écrit scripts/migration/donnees.sql : le contenu du bar, prêt à verser dans une base neuve dont le schéma vient des
# migrations. À lancer après importer.ts, sur la base locale.
#
#   scripts/migration/donnees.sh <conteneur> <base>
#
# Laissés de côté : les comptes de l'équipe et leurs sessions, les réglages de chacun, le journal des migrations.
set -euo pipefail
conteneur=${1:?conteneur Postgres}
base=${2:?nom de la base}
sortie="$(dirname "$0")/donnees.sql"
{
	echo '-- Contenu repris du PocketBase de latavernedesaventuriers.fr (30/12/2026). Fabriqué par donnees.sh : ne pas retoucher à la main.'
	docker exec "$conteneur" pg_dump -U postgres "$base" --data-only --rows-per-insert=20 --column-inserts --no-owner --no-comments \
		--exclude-table-data='equipe*' --exclude-table-data='payload_*' |
		# les réglages de session de pg_dump, en tête seulement (plus bas, une ligne vide fait partie d'un texte)
		sed -E -e '1,/^INSERT/{/^(SET |SELECT pg_catalog\.set_config)/d}' -e '/^\\(un)?restrict /d' |
		grep -vE "setval\('public\.(equipe|payload)_"
} >"$sortie"
wc -c "$sortie"
