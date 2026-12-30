import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_evenements_genre" AS ENUM('quiz', 'loup-garou', 'jeu-de-role', 'decouverte', 'tournoi', 'fete', 'programme', 'autre');
  CREATE TYPE "public"."enum_evenements_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__evenements_v_version_genre" AS ENUM('quiz', 'loup-garou', 'jeu-de-role', 'decouverte', 'tournoi', 'fete', 'programme', 'autre');
  CREATE TYPE "public"."enum__evenements_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum_produits_rayon" AS ENUM('cocktails', 'mocktails', 'shooters', 'long-drinks', 'planches', 'plaisirs', 'bieres-pression', 'bieres-bouteille', 'vins-rouges', 'vins-blancs', 'vins-roses', 'softs', 'chaudes');
  CREATE TYPE "public"."enum__produits_v_version_rayon" AS ENUM('cocktails', 'mocktails', 'shooters', 'long-drinks', 'planches', 'plaisirs', 'bieres-pression', 'bieres-bouteille', 'vins-rouges', 'vins-blancs', 'vins-roses', 'softs', 'chaudes');
  CREATE TYPE "public"."enum_accueil_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__accueil_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum_agenda_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__agenda_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum_la_carte_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__la_carte_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum_ludotheque_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__ludotheque_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum_reservation_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__reservation_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum_contact_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__contact_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum_qui_sommes_nous_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__qui_sommes_nous_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum_mentions_legales_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__mentions_legales_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum_site_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__site_v_version_status" AS ENUM('draft', 'published');
  CREATE TABLE "evenements" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"titre" varchar,
  	"date" timestamp(3) with time zone,
  	"heure" varchar,
  	"genre" "enum_evenements_genre" DEFAULT 'autre',
  	"affiche_id" integer,
  	"resume" varchar,
  	"description" jsonb,
  	"autre_date" timestamp(3) with time zone,
  	"fin" varchar,
  	"bouton_texte" varchar DEFAULT 'Réserver ma place',
  	"bouton_lien" varchar DEFAULT '/reservation',
  	"a_la_une" boolean DEFAULT false,
  	"adresse" varchar,
  	"ancien_id" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"deleted_at" timestamp(3) with time zone,
  	"_status" "enum_evenements_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "_evenements_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_titre" varchar,
  	"version_date" timestamp(3) with time zone,
  	"version_heure" varchar,
  	"version_genre" "enum__evenements_v_version_genre" DEFAULT 'autre',
  	"version_affiche_id" integer,
  	"version_resume" varchar,
  	"version_description" jsonb,
  	"version_autre_date" timestamp(3) with time zone,
  	"version_fin" varchar,
  	"version_bouton_texte" varchar DEFAULT 'Réserver ma place',
  	"version_bouton_lien" varchar DEFAULT '/reservation',
  	"version_a_la_une" boolean DEFAULT false,
  	"version_adresse" varchar,
  	"version_ancien_id" varchar,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version_deleted_at" timestamp(3) with time zone,
  	"version__status" "enum__evenements_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean,
  	"autosave" boolean
  );
  
  CREATE TABLE "produits" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"nom" varchar NOT NULL,
  	"rayon" "enum_produits_rayon" NOT NULL,
  	"prix" numeric NOT NULL,
  	"prix_grand" numeric,
  	"volume" numeric,
  	"description" varchar,
  	"image_id" integer,
  	"epuise" boolean DEFAULT false,
  	"cache" boolean DEFAULT false,
  	"ordre" numeric DEFAULT 999,
  	"ancien_id" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"deleted_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "_produits_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_nom" varchar NOT NULL,
  	"version_rayon" "enum__produits_v_version_rayon" NOT NULL,
  	"version_prix" numeric NOT NULL,
  	"version_prix_grand" numeric,
  	"version_volume" numeric,
  	"version_description" varchar,
  	"version_image_id" integer,
  	"version_epuise" boolean DEFAULT false,
  	"version_cache" boolean DEFAULT false,
  	"version_ordre" numeric DEFAULT 999,
  	"version_ancien_id" varchar,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version_deleted_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "medias" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"description" varchar NOT NULL,
  	"ancien_id" varchar,
  	"prefix" varchar DEFAULT 'medias',
  	"_objectkey" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"deleted_at" timestamp(3) with time zone,
  	"url" varchar,
  	"thumbnail_u_r_l" varchar,
  	"filename" varchar,
  	"mime_type" varchar,
  	"filesize" numeric,
  	"width" numeric,
  	"height" numeric,
  	"focal_x" numeric,
  	"focal_y" numeric,
  	"sizes_vignette_url" varchar,
  	"sizes_vignette_width" numeric,
  	"sizes_vignette_height" numeric,
  	"sizes_vignette_mime_type" varchar,
  	"sizes_vignette_filesize" numeric,
  	"sizes_vignette_filename" varchar,
  	"sizes_partage_url" varchar,
  	"sizes_partage_width" numeric,
  	"sizes_partage_height" numeric,
  	"sizes_partage_mime_type" varchar,
  	"sizes_partage_filesize" numeric,
  	"sizes_partage_filename" varchar
  );
  
  CREATE TABLE "equipe_sessions" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"created_at" timestamp(3) with time zone,
  	"expires_at" timestamp(3) with time zone NOT NULL
  );
  
  CREATE TABLE "equipe" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"prenom" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"email" varchar NOT NULL,
  	"reset_password_token" varchar,
  	"reset_password_expiration" timestamp(3) with time zone,
  	"salt" varchar,
  	"hash" varchar,
  	"reset_password_requested_at" timestamp(3) with time zone,
  	"login_attempts" numeric DEFAULT 0,
  	"lock_until" timestamp(3) with time zone
  );
  
  CREATE TABLE "payload_kv" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"key" varchar NOT NULL,
  	"data" jsonb NOT NULL
  );
  
  CREATE TABLE "payload_locked_documents" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"global_slug" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload_locked_documents_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"medias_id" integer,
  	"equipe_id" integer
  );
  
  CREATE TABLE "payload_preferences" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"key" varchar,
  	"value" jsonb,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload_preferences_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"equipe_id" integer
  );
  
  CREATE TABLE "payload_migrations" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar,
  	"batch" numeric,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "pratique_exceptions" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"motif" varchar NOT NULL,
  	"du" timestamp(3) with time zone NOT NULL,
  	"au" timestamp(3) with time zone,
  	"ouvert" boolean DEFAULT false,
  	"de" varchar,
  	"a" varchar
  );
  
  CREATE TABLE "pratique" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"annonce_active" boolean DEFAULT false,
  	"annonce_texte" varchar,
  	"annonce_lien" varchar,
  	"annonce_jusquau" timestamp(3) with time zone,
  	"horaires_lundi_ouvert" boolean DEFAULT true,
  	"horaires_lundi_de" varchar,
  	"horaires_lundi_a" varchar,
  	"horaires_mardi_ouvert" boolean DEFAULT true,
  	"horaires_mardi_de" varchar,
  	"horaires_mardi_a" varchar,
  	"horaires_mercredi_ouvert" boolean DEFAULT true,
  	"horaires_mercredi_de" varchar,
  	"horaires_mercredi_a" varchar,
  	"horaires_jeudi_ouvert" boolean DEFAULT true,
  	"horaires_jeudi_de" varchar,
  	"horaires_jeudi_a" varchar,
  	"horaires_vendredi_ouvert" boolean DEFAULT true,
  	"horaires_vendredi_de" varchar,
  	"horaires_vendredi_a" varchar,
  	"horaires_samedi_ouvert" boolean DEFAULT true,
  	"horaires_samedi_de" varchar,
  	"horaires_samedi_a" varchar,
  	"horaires_dimanche_ouvert" boolean DEFAULT true,
  	"horaires_dimanche_de" varchar,
  	"horaires_dimanche_a" varchar,
  	"rue" varchar NOT NULL,
  	"code_postal" varchar NOT NULL,
  	"ville" varchar NOT NULL,
  	"maps" varchar,
  	"telephone" varchar,
  	"email" varchar,
  	"instagram" varchar,
  	"facebook" varchar,
  	"myludo" varchar,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "_pratique_v_version_exceptions" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"motif" varchar NOT NULL,
  	"du" timestamp(3) with time zone NOT NULL,
  	"au" timestamp(3) with time zone,
  	"ouvert" boolean DEFAULT false,
  	"de" varchar,
  	"a" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_pratique_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"version_annonce_active" boolean DEFAULT false,
  	"version_annonce_texte" varchar,
  	"version_annonce_lien" varchar,
  	"version_annonce_jusquau" timestamp(3) with time zone,
  	"version_horaires_lundi_ouvert" boolean DEFAULT true,
  	"version_horaires_lundi_de" varchar,
  	"version_horaires_lundi_a" varchar,
  	"version_horaires_mardi_ouvert" boolean DEFAULT true,
  	"version_horaires_mardi_de" varchar,
  	"version_horaires_mardi_a" varchar,
  	"version_horaires_mercredi_ouvert" boolean DEFAULT true,
  	"version_horaires_mercredi_de" varchar,
  	"version_horaires_mercredi_a" varchar,
  	"version_horaires_jeudi_ouvert" boolean DEFAULT true,
  	"version_horaires_jeudi_de" varchar,
  	"version_horaires_jeudi_a" varchar,
  	"version_horaires_vendredi_ouvert" boolean DEFAULT true,
  	"version_horaires_vendredi_de" varchar,
  	"version_horaires_vendredi_a" varchar,
  	"version_horaires_samedi_ouvert" boolean DEFAULT true,
  	"version_horaires_samedi_de" varchar,
  	"version_horaires_samedi_a" varchar,
  	"version_horaires_dimanche_ouvert" boolean DEFAULT true,
  	"version_horaires_dimanche_de" varchar,
  	"version_horaires_dimanche_a" varchar,
  	"version_rue" varchar NOT NULL,
  	"version_code_postal" varchar NOT NULL,
  	"version_ville" varchar NOT NULL,
  	"version_maps" varchar,
  	"version_telephone" varchar,
  	"version_email" varchar,
  	"version_instagram" varchar,
  	"version_facebook" varchar,
  	"version_myludo" varchar,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "battle_cocktails" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"gauche_nom" varchar NOT NULL,
  	"gauche_points" numeric DEFAULT 0,
  	"gauche_etoiles" numeric DEFAULT 0,
  	"gauche_ingredients" varchar,
  	"gauche_image_id" integer,
  	"droite_nom" varchar NOT NULL,
  	"droite_points" numeric DEFAULT 0,
  	"droite_etoiles" numeric DEFAULT 0,
  	"droite_ingredients" varchar,
  	"droite_image_id" integer,
  	"titre" varchar,
  	"regles" jsonb,
  	"mots_serie" varchar DEFAULT 'victoires d’affilée',
  	"seo_titre" varchar,
  	"seo_description" varchar,
  	"seo_image_id" integer,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "_battle_cocktails_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"version_gauche_nom" varchar NOT NULL,
  	"version_gauche_points" numeric DEFAULT 0,
  	"version_gauche_etoiles" numeric DEFAULT 0,
  	"version_gauche_ingredients" varchar,
  	"version_gauche_image_id" integer,
  	"version_droite_nom" varchar NOT NULL,
  	"version_droite_points" numeric DEFAULT 0,
  	"version_droite_etoiles" numeric DEFAULT 0,
  	"version_droite_ingredients" varchar,
  	"version_droite_image_id" integer,
  	"version_titre" varchar,
  	"version_regles" jsonb,
  	"version_mots_serie" varchar DEFAULT 'victoires d’affilée',
  	"version_seo_titre" varchar,
  	"version_seo_description" varchar,
  	"version_seo_image_id" integer,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "battle_mocktails" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"gauche_nom" varchar NOT NULL,
  	"gauche_points" numeric DEFAULT 0,
  	"gauche_etoiles" numeric DEFAULT 0,
  	"gauche_ingredients" varchar,
  	"gauche_image_id" integer,
  	"droite_nom" varchar NOT NULL,
  	"droite_points" numeric DEFAULT 0,
  	"droite_etoiles" numeric DEFAULT 0,
  	"droite_ingredients" varchar,
  	"droite_image_id" integer,
  	"titre" varchar,
  	"regles" jsonb,
  	"mots_serie" varchar DEFAULT 'victoires d’affilée',
  	"seo_titre" varchar,
  	"seo_description" varchar,
  	"seo_image_id" integer,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "_battle_mocktails_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"version_gauche_nom" varchar NOT NULL,
  	"version_gauche_points" numeric DEFAULT 0,
  	"version_gauche_etoiles" numeric DEFAULT 0,
  	"version_gauche_ingredients" varchar,
  	"version_gauche_image_id" integer,
  	"version_droite_nom" varchar NOT NULL,
  	"version_droite_points" numeric DEFAULT 0,
  	"version_droite_etoiles" numeric DEFAULT 0,
  	"version_droite_ingredients" varchar,
  	"version_droite_image_id" integer,
  	"version_titre" varchar,
  	"version_regles" jsonb,
  	"version_mots_serie" varchar DEFAULT 'victoires d’affilée',
  	"version_seo_titre" varchar,
  	"version_seo_description" varchar,
  	"version_seo_image_id" integer,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "accueil" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"hero_titre" varchar,
  	"hero_accroche" varchar,
  	"hero_bouton_plein_texte" varchar,
  	"hero_bouton_plein_lien" varchar,
  	"hero_bouton_simple_texte" varchar,
  	"hero_bouton_simple_lien" varchar,
  	"soirees_titre" varchar,
  	"soirees_vide" varchar DEFAULT 'Nos prochains événements seront bientôt disponibles.',
  	"soirees_bouton_texte" varchar,
  	"soirees_bouton_lien" varchar,
  	"histoire_titre" varchar,
  	"histoire_texte" jsonb,
  	"histoire_image_id" integer,
  	"histoire_bouton_texte" varchar,
  	"histoire_bouton_lien" varchar,
  	"venue_titre" varchar,
  	"venue_texte" jsonb,
  	"venue_image_id" integer,
  	"venue_bouton_plein_texte" varchar,
  	"venue_bouton_plein_lien" varchar,
  	"venue_bouton_simple_texte" varchar,
  	"venue_bouton_simple_lien" varchar,
  	"seo_titre" varchar,
  	"seo_description" varchar,
  	"seo_image_id" integer,
  	"_status" "enum_accueil_status" DEFAULT 'draft',
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "_accueil_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"version_hero_titre" varchar,
  	"version_hero_accroche" varchar,
  	"version_hero_bouton_plein_texte" varchar,
  	"version_hero_bouton_plein_lien" varchar,
  	"version_hero_bouton_simple_texte" varchar,
  	"version_hero_bouton_simple_lien" varchar,
  	"version_soirees_titre" varchar,
  	"version_soirees_vide" varchar DEFAULT 'Nos prochains événements seront bientôt disponibles.',
  	"version_soirees_bouton_texte" varchar,
  	"version_soirees_bouton_lien" varchar,
  	"version_histoire_titre" varchar,
  	"version_histoire_texte" jsonb,
  	"version_histoire_image_id" integer,
  	"version_histoire_bouton_texte" varchar,
  	"version_histoire_bouton_lien" varchar,
  	"version_venue_titre" varchar,
  	"version_venue_texte" jsonb,
  	"version_venue_image_id" integer,
  	"version_venue_bouton_plein_texte" varchar,
  	"version_venue_bouton_plein_lien" varchar,
  	"version_venue_bouton_simple_texte" varchar,
  	"version_venue_bouton_simple_lien" varchar,
  	"version_seo_titre" varchar,
  	"version_seo_description" varchar,
  	"version_seo_image_id" integer,
  	"version__status" "enum__accueil_v_version_status" DEFAULT 'draft',
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean,
  	"autosave" boolean
  );
  
  CREATE TABLE "agenda" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"titre" varchar,
  	"intro" jsonb,
  	"titre_une" varchar DEFAULT 'À la une',
  	"titre_avenir" varchar DEFAULT 'Les prochaines quêtes',
  	"titre_passees" varchar DEFAULT 'Les chroniques',
  	"vide" varchar DEFAULT 'Le prochain programme arrive bientôt. Suivez-nous sur Instagram pour ne rien manquer.',
  	"rendez_vous_quiz_titre" varchar DEFAULT '*S*oirées quiz et blind test à *N*antes',
  	"rendez_vous_quiz_texte" jsonb,
  	"rendez_vous_quiz_seo_description" varchar,
  	"rendez_vous_loup_garou_titre" varchar DEFAULT '*S*oirées loup-garou à *N*antes',
  	"rendez_vous_loup_garou_texte" jsonb,
  	"rendez_vous_loup_garou_seo_description" varchar,
  	"rendez_vous_jeu_de_role_titre" varchar DEFAULT '*S*oirées jeu de rôle à *N*antes',
  	"rendez_vous_jeu_de_role_texte" jsonb,
  	"rendez_vous_jeu_de_role_seo_description" varchar,
  	"rendez_vous_decouverte_titre" varchar DEFAULT '*S*oirées jeux de société à *N*antes',
  	"rendez_vous_decouverte_texte" jsonb,
  	"rendez_vous_decouverte_seo_description" varchar,
  	"rendez_vous_tournoi_titre" varchar DEFAULT '*T*ournois de jeux à *N*antes',
  	"rendez_vous_tournoi_texte" jsonb,
  	"rendez_vous_tournoi_seo_description" varchar,
  	"seo_titre" varchar,
  	"seo_description" varchar,
  	"seo_image_id" integer,
  	"_status" "enum_agenda_status" DEFAULT 'draft',
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "_agenda_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"version_titre" varchar,
  	"version_intro" jsonb,
  	"version_titre_une" varchar DEFAULT 'À la une',
  	"version_titre_avenir" varchar DEFAULT 'Les prochaines quêtes',
  	"version_titre_passees" varchar DEFAULT 'Les chroniques',
  	"version_vide" varchar DEFAULT 'Le prochain programme arrive bientôt. Suivez-nous sur Instagram pour ne rien manquer.',
  	"version_rendez_vous_quiz_titre" varchar DEFAULT '*S*oirées quiz et blind test à *N*antes',
  	"version_rendez_vous_quiz_texte" jsonb,
  	"version_rendez_vous_quiz_seo_description" varchar,
  	"version_rendez_vous_loup_garou_titre" varchar DEFAULT '*S*oirées loup-garou à *N*antes',
  	"version_rendez_vous_loup_garou_texte" jsonb,
  	"version_rendez_vous_loup_garou_seo_description" varchar,
  	"version_rendez_vous_jeu_de_role_titre" varchar DEFAULT '*S*oirées jeu de rôle à *N*antes',
  	"version_rendez_vous_jeu_de_role_texte" jsonb,
  	"version_rendez_vous_jeu_de_role_seo_description" varchar,
  	"version_rendez_vous_decouverte_titre" varchar DEFAULT '*S*oirées jeux de société à *N*antes',
  	"version_rendez_vous_decouverte_texte" jsonb,
  	"version_rendez_vous_decouverte_seo_description" varchar,
  	"version_rendez_vous_tournoi_titre" varchar DEFAULT '*T*ournois de jeux à *N*antes',
  	"version_rendez_vous_tournoi_texte" jsonb,
  	"version_rendez_vous_tournoi_seo_description" varchar,
  	"version_seo_titre" varchar,
  	"version_seo_description" varchar,
  	"version_seo_image_id" integer,
  	"version__status" "enum__agenda_v_version_status" DEFAULT 'draft',
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean,
  	"autosave" boolean
  );
  
  CREATE TABLE "la_carte" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"titre" varchar,
  	"intro" varchar,
  	"rayons_cocktails_titre" varchar DEFAULT 'Cocktails',
  	"rayons_cocktails_phrase" varchar,
  	"rayons_mocktails_titre" varchar DEFAULT 'Mocktails (sans alcool)',
  	"rayons_mocktails_phrase" varchar,
  	"rayons_shooters_titre" varchar DEFAULT 'Shooters',
  	"rayons_shooters_phrase" varchar,
  	"rayons_long_drinks_titre" varchar DEFAULT 'Short / long drinks',
  	"rayons_long_drinks_phrase" varchar,
  	"rayons_planches_titre" varchar DEFAULT 'Planches à partager',
  	"rayons_planches_phrase" varchar,
  	"rayons_plaisirs_titre" varchar DEFAULT 'Plaisirs du voyageur',
  	"rayons_plaisirs_phrase" varchar,
  	"rayons_bieres_pression_titre" varchar DEFAULT 'Bières pression',
  	"rayons_bieres_pression_phrase" varchar,
  	"rayons_bieres_bouteille_titre" varchar DEFAULT 'Bières en bouteille',
  	"rayons_bieres_bouteille_phrase" varchar,
  	"rayons_vins_rouges_titre" varchar DEFAULT 'Vins rouges',
  	"rayons_vins_rouges_phrase" varchar,
  	"rayons_vins_blancs_titre" varchar DEFAULT 'Vins blancs',
  	"rayons_vins_blancs_phrase" varchar,
  	"rayons_vins_roses_titre" varchar DEFAULT 'Vins rosés',
  	"rayons_vins_roses_phrase" varchar,
  	"rayons_softs_titre" varchar DEFAULT 'Boissons fraîches',
  	"rayons_softs_phrase" varchar,
  	"rayons_chaudes_titre" varchar DEFAULT 'Boissons chaudes',
  	"rayons_chaudes_phrase" varchar,
  	"battle_titre" varchar,
  	"battle_phrase" varchar,
  	"battle_bouton_cocktails" varchar DEFAULT 'Battle des cocktails',
  	"battle_bouton_mocktails" varchar DEFAULT 'Battle des mocktails',
  	"mention" varchar DEFAULT 'L’abus d’alcool est dangereux pour la santé, à consommer avec modération.',
  	"seo_titre" varchar,
  	"seo_description" varchar,
  	"seo_image_id" integer,
  	"_status" "enum_la_carte_status" DEFAULT 'draft',
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "_la_carte_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"version_titre" varchar,
  	"version_intro" varchar,
  	"version_rayons_cocktails_titre" varchar DEFAULT 'Cocktails',
  	"version_rayons_cocktails_phrase" varchar,
  	"version_rayons_mocktails_titre" varchar DEFAULT 'Mocktails (sans alcool)',
  	"version_rayons_mocktails_phrase" varchar,
  	"version_rayons_shooters_titre" varchar DEFAULT 'Shooters',
  	"version_rayons_shooters_phrase" varchar,
  	"version_rayons_long_drinks_titre" varchar DEFAULT 'Short / long drinks',
  	"version_rayons_long_drinks_phrase" varchar,
  	"version_rayons_planches_titre" varchar DEFAULT 'Planches à partager',
  	"version_rayons_planches_phrase" varchar,
  	"version_rayons_plaisirs_titre" varchar DEFAULT 'Plaisirs du voyageur',
  	"version_rayons_plaisirs_phrase" varchar,
  	"version_rayons_bieres_pression_titre" varchar DEFAULT 'Bières pression',
  	"version_rayons_bieres_pression_phrase" varchar,
  	"version_rayons_bieres_bouteille_titre" varchar DEFAULT 'Bières en bouteille',
  	"version_rayons_bieres_bouteille_phrase" varchar,
  	"version_rayons_vins_rouges_titre" varchar DEFAULT 'Vins rouges',
  	"version_rayons_vins_rouges_phrase" varchar,
  	"version_rayons_vins_blancs_titre" varchar DEFAULT 'Vins blancs',
  	"version_rayons_vins_blancs_phrase" varchar,
  	"version_rayons_vins_roses_titre" varchar DEFAULT 'Vins rosés',
  	"version_rayons_vins_roses_phrase" varchar,
  	"version_rayons_softs_titre" varchar DEFAULT 'Boissons fraîches',
  	"version_rayons_softs_phrase" varchar,
  	"version_rayons_chaudes_titre" varchar DEFAULT 'Boissons chaudes',
  	"version_rayons_chaudes_phrase" varchar,
  	"version_battle_titre" varchar,
  	"version_battle_phrase" varchar,
  	"version_battle_bouton_cocktails" varchar DEFAULT 'Battle des cocktails',
  	"version_battle_bouton_mocktails" varchar DEFAULT 'Battle des mocktails',
  	"version_mention" varchar DEFAULT 'L’abus d’alcool est dangereux pour la santé, à consommer avec modération.',
  	"version_seo_titre" varchar,
  	"version_seo_description" varchar,
  	"version_seo_image_id" integer,
  	"version__status" "enum__la_carte_v_version_status" DEFAULT 'draft',
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean,
  	"autosave" boolean
  );
  
  CREATE TABLE "ludotheque_jeux" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"nom" varchar,
  	"texte" varchar,
  	"image_id" integer,
  	"bouton" varchar DEFAULT 'Découvrir',
  	"lien" varchar
  );
  
  CREATE TABLE "ludotheque" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"titre" varchar,
  	"intro" jsonb,
  	"titre_jeux" varchar,
  	"myludo_titre" varchar,
  	"myludo_texte" varchar,
  	"myludo_image_id" integer,
  	"myludo_bouton_texte" varchar,
  	"myludo_bouton_lien" varchar,
  	"seo_titre" varchar,
  	"seo_description" varchar,
  	"seo_image_id" integer,
  	"_status" "enum_ludotheque_status" DEFAULT 'draft',
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "_ludotheque_v_version_jeux" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"nom" varchar,
  	"texte" varchar,
  	"image_id" integer,
  	"bouton" varchar DEFAULT 'Découvrir',
  	"lien" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_ludotheque_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"version_titre" varchar,
  	"version_intro" jsonb,
  	"version_titre_jeux" varchar,
  	"version_myludo_titre" varchar,
  	"version_myludo_texte" varchar,
  	"version_myludo_image_id" integer,
  	"version_myludo_bouton_texte" varchar,
  	"version_myludo_bouton_lien" varchar,
  	"version_seo_titre" varchar,
  	"version_seo_description" varchar,
  	"version_seo_image_id" integer,
  	"version__status" "enum__ludotheque_v_version_status" DEFAULT 'draft',
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean,
  	"autosave" boolean
  );
  
  CREATE TABLE "reservation" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"titre" varchar,
  	"texte" jsonb,
  	"image_id" integer,
  	"bouton_instagram" varchar DEFAULT 'Réserver sur Instagram',
  	"bouton_facebook" varchar DEFAULT 'Réserver sur Facebook',
  	"bouton_telephone" varchar DEFAULT 'Appeler la taverne',
  	"seo_titre" varchar,
  	"seo_description" varchar,
  	"seo_image_id" integer,
  	"_status" "enum_reservation_status" DEFAULT 'draft',
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "_reservation_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"version_titre" varchar,
  	"version_texte" jsonb,
  	"version_image_id" integer,
  	"version_bouton_instagram" varchar DEFAULT 'Réserver sur Instagram',
  	"version_bouton_facebook" varchar DEFAULT 'Réserver sur Facebook',
  	"version_bouton_telephone" varchar DEFAULT 'Appeler la taverne',
  	"version_seo_titre" varchar,
  	"version_seo_description" varchar,
  	"version_seo_image_id" integer,
  	"version__status" "enum__reservation_v_version_status" DEFAULT 'draft',
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean,
  	"autosave" boolean
  );
  
  CREATE TABLE "contact" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"titre" varchar,
  	"texte" jsonb,
  	"image_id" integer,
  	"acces" jsonb,
  	"plan_id" integer,
  	"titre_horaires" varchar DEFAULT 'Horaires',
  	"titre_adresse" varchar DEFAULT 'Adresse',
  	"titre_ecrire" varchar DEFAULT 'Nous écrire',
  	"bouton_maps" varchar DEFAULT 'Google Maps',
  	"seo_titre" varchar,
  	"seo_description" varchar,
  	"seo_image_id" integer,
  	"_status" "enum_contact_status" DEFAULT 'draft',
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "_contact_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"version_titre" varchar,
  	"version_texte" jsonb,
  	"version_image_id" integer,
  	"version_acces" jsonb,
  	"version_plan_id" integer,
  	"version_titre_horaires" varchar DEFAULT 'Horaires',
  	"version_titre_adresse" varchar DEFAULT 'Adresse',
  	"version_titre_ecrire" varchar DEFAULT 'Nous écrire',
  	"version_bouton_maps" varchar DEFAULT 'Google Maps',
  	"version_seo_titre" varchar,
  	"version_seo_description" varchar,
  	"version_seo_image_id" integer,
  	"version__status" "enum__contact_v_version_status" DEFAULT 'draft',
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean,
  	"autosave" boolean
  );
  
  CREATE TABLE "qui_sommes_nous_chapitres" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"titre" varchar,
  	"texte" jsonb,
  	"image_id" integer,
  	"infos" boolean DEFAULT false
  );
  
  CREATE TABLE "qui_sommes_nous" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"titre" varchar,
  	"image_id" integer,
  	"seo_titre" varchar,
  	"seo_description" varchar,
  	"seo_image_id" integer,
  	"_status" "enum_qui_sommes_nous_status" DEFAULT 'draft',
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "_qui_sommes_nous_v_version_chapitres" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"titre" varchar,
  	"texte" jsonb,
  	"image_id" integer,
  	"infos" boolean DEFAULT false,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_qui_sommes_nous_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"version_titre" varchar,
  	"version_image_id" integer,
  	"version_seo_titre" varchar,
  	"version_seo_description" varchar,
  	"version_seo_image_id" integer,
  	"version__status" "enum__qui_sommes_nous_v_version_status" DEFAULT 'draft',
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean,
  	"autosave" boolean
  );
  
  CREATE TABLE "mentions_legales" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"titre" varchar,
  	"texte" jsonb,
  	"seo_titre" varchar,
  	"seo_description" varchar,
  	"seo_image_id" integer,
  	"_status" "enum_mentions_legales_status" DEFAULT 'draft',
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "_mentions_legales_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"version_titre" varchar,
  	"version_texte" jsonb,
  	"version_seo_titre" varchar,
  	"version_seo_description" varchar,
  	"version_seo_image_id" integer,
  	"version__status" "enum__mentions_legales_v_version_status" DEFAULT 'draft',
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean,
  	"autosave" boolean
  );
  
  CREATE TABLE "site_menu" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"texte" varchar,
  	"lien" varchar
  );
  
  CREATE TABLE "site_pied_liens" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"texte" varchar,
  	"lien" varchar
  );
  
  CREATE TABLE "site_pied" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"titre" varchar
  );
  
  CREATE TABLE "site" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"reserver" varchar DEFAULT 'Réserver',
  	"titre_reseaux" varchar DEFAULT 'Réseaux sociaux',
  	"phrase_pied" varchar,
  	"introuvable_titre" varchar DEFAULT '*C*ette pièce n’existe pas',
  	"introuvable_texte" varchar DEFAULT 'La porte donne sur un mur. Le plan, lui, connaît le chemin du retour.',
  	"introuvable_bouton" varchar DEFAULT 'Revenir à la taverne',
  	"mots_ouvert" varchar DEFAULT 'Ouvert maintenant',
  	"mots_ferme" varchar DEFAULT 'Fermé pour l’instant',
  	"mots_epuise" varchar DEFAULT 'Épuisé ce soir',
  	"mots_voir_soiree" varchar DEFAULT 'Voir la soirée',
  	"mots_tout_agenda" varchar DEFAULT 'Tout l’agenda',
  	"seo_titre" varchar,
  	"seo_description" varchar,
  	"seo_image_id" integer,
  	"_status" "enum_site_status" DEFAULT 'draft',
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "_site_v_version_menu" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"texte" varchar,
  	"lien" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_site_v_version_pied_liens" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"texte" varchar,
  	"lien" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_site_v_version_pied" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"titre" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_site_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"version_reserver" varchar DEFAULT 'Réserver',
  	"version_titre_reseaux" varchar DEFAULT 'Réseaux sociaux',
  	"version_phrase_pied" varchar,
  	"version_introuvable_titre" varchar DEFAULT '*C*ette pièce n’existe pas',
  	"version_introuvable_texte" varchar DEFAULT 'La porte donne sur un mur. Le plan, lui, connaît le chemin du retour.',
  	"version_introuvable_bouton" varchar DEFAULT 'Revenir à la taverne',
  	"version_mots_ouvert" varchar DEFAULT 'Ouvert maintenant',
  	"version_mots_ferme" varchar DEFAULT 'Fermé pour l’instant',
  	"version_mots_epuise" varchar DEFAULT 'Épuisé ce soir',
  	"version_mots_voir_soiree" varchar DEFAULT 'Voir la soirée',
  	"version_mots_tout_agenda" varchar DEFAULT 'Tout l’agenda',
  	"version_seo_titre" varchar,
  	"version_seo_description" varchar,
  	"version_seo_image_id" integer,
  	"version__status" "enum__site_v_version_status" DEFAULT 'draft',
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean,
  	"autosave" boolean
  );
  
  ALTER TABLE "evenements" ADD CONSTRAINT "evenements_affiche_id_medias_id_fk" FOREIGN KEY ("affiche_id") REFERENCES "public"."medias"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_evenements_v" ADD CONSTRAINT "_evenements_v_parent_id_evenements_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."evenements"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_evenements_v" ADD CONSTRAINT "_evenements_v_version_affiche_id_medias_id_fk" FOREIGN KEY ("version_affiche_id") REFERENCES "public"."medias"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "produits" ADD CONSTRAINT "produits_image_id_medias_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."medias"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_produits_v" ADD CONSTRAINT "_produits_v_parent_id_produits_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."produits"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_produits_v" ADD CONSTRAINT "_produits_v_version_image_id_medias_id_fk" FOREIGN KEY ("version_image_id") REFERENCES "public"."medias"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "equipe_sessions" ADD CONSTRAINT "equipe_sessions_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."equipe"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."payload_locked_documents"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_medias_fk" FOREIGN KEY ("medias_id") REFERENCES "public"."medias"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_equipe_fk" FOREIGN KEY ("equipe_id") REFERENCES "public"."equipe"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_preferences_rels" ADD CONSTRAINT "payload_preferences_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."payload_preferences"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_preferences_rels" ADD CONSTRAINT "payload_preferences_rels_equipe_fk" FOREIGN KEY ("equipe_id") REFERENCES "public"."equipe"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "pratique_exceptions" ADD CONSTRAINT "pratique_exceptions_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pratique"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pratique_v_version_exceptions" ADD CONSTRAINT "_pratique_v_version_exceptions_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pratique_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "battle_cocktails" ADD CONSTRAINT "battle_cocktails_gauche_image_id_medias_id_fk" FOREIGN KEY ("gauche_image_id") REFERENCES "public"."medias"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "battle_cocktails" ADD CONSTRAINT "battle_cocktails_droite_image_id_medias_id_fk" FOREIGN KEY ("droite_image_id") REFERENCES "public"."medias"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "battle_cocktails" ADD CONSTRAINT "battle_cocktails_seo_image_id_medias_id_fk" FOREIGN KEY ("seo_image_id") REFERENCES "public"."medias"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_battle_cocktails_v" ADD CONSTRAINT "_battle_cocktails_v_version_gauche_image_id_medias_id_fk" FOREIGN KEY ("version_gauche_image_id") REFERENCES "public"."medias"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_battle_cocktails_v" ADD CONSTRAINT "_battle_cocktails_v_version_droite_image_id_medias_id_fk" FOREIGN KEY ("version_droite_image_id") REFERENCES "public"."medias"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_battle_cocktails_v" ADD CONSTRAINT "_battle_cocktails_v_version_seo_image_id_medias_id_fk" FOREIGN KEY ("version_seo_image_id") REFERENCES "public"."medias"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "battle_mocktails" ADD CONSTRAINT "battle_mocktails_gauche_image_id_medias_id_fk" FOREIGN KEY ("gauche_image_id") REFERENCES "public"."medias"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "battle_mocktails" ADD CONSTRAINT "battle_mocktails_droite_image_id_medias_id_fk" FOREIGN KEY ("droite_image_id") REFERENCES "public"."medias"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "battle_mocktails" ADD CONSTRAINT "battle_mocktails_seo_image_id_medias_id_fk" FOREIGN KEY ("seo_image_id") REFERENCES "public"."medias"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_battle_mocktails_v" ADD CONSTRAINT "_battle_mocktails_v_version_gauche_image_id_medias_id_fk" FOREIGN KEY ("version_gauche_image_id") REFERENCES "public"."medias"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_battle_mocktails_v" ADD CONSTRAINT "_battle_mocktails_v_version_droite_image_id_medias_id_fk" FOREIGN KEY ("version_droite_image_id") REFERENCES "public"."medias"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_battle_mocktails_v" ADD CONSTRAINT "_battle_mocktails_v_version_seo_image_id_medias_id_fk" FOREIGN KEY ("version_seo_image_id") REFERENCES "public"."medias"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "accueil" ADD CONSTRAINT "accueil_histoire_image_id_medias_id_fk" FOREIGN KEY ("histoire_image_id") REFERENCES "public"."medias"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "accueil" ADD CONSTRAINT "accueil_venue_image_id_medias_id_fk" FOREIGN KEY ("venue_image_id") REFERENCES "public"."medias"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "accueil" ADD CONSTRAINT "accueil_seo_image_id_medias_id_fk" FOREIGN KEY ("seo_image_id") REFERENCES "public"."medias"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_accueil_v" ADD CONSTRAINT "_accueil_v_version_histoire_image_id_medias_id_fk" FOREIGN KEY ("version_histoire_image_id") REFERENCES "public"."medias"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_accueil_v" ADD CONSTRAINT "_accueil_v_version_venue_image_id_medias_id_fk" FOREIGN KEY ("version_venue_image_id") REFERENCES "public"."medias"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_accueil_v" ADD CONSTRAINT "_accueil_v_version_seo_image_id_medias_id_fk" FOREIGN KEY ("version_seo_image_id") REFERENCES "public"."medias"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "agenda" ADD CONSTRAINT "agenda_seo_image_id_medias_id_fk" FOREIGN KEY ("seo_image_id") REFERENCES "public"."medias"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_agenda_v" ADD CONSTRAINT "_agenda_v_version_seo_image_id_medias_id_fk" FOREIGN KEY ("version_seo_image_id") REFERENCES "public"."medias"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "la_carte" ADD CONSTRAINT "la_carte_seo_image_id_medias_id_fk" FOREIGN KEY ("seo_image_id") REFERENCES "public"."medias"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_la_carte_v" ADD CONSTRAINT "_la_carte_v_version_seo_image_id_medias_id_fk" FOREIGN KEY ("version_seo_image_id") REFERENCES "public"."medias"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "ludotheque_jeux" ADD CONSTRAINT "ludotheque_jeux_image_id_medias_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."medias"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "ludotheque_jeux" ADD CONSTRAINT "ludotheque_jeux_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."ludotheque"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "ludotheque" ADD CONSTRAINT "ludotheque_myludo_image_id_medias_id_fk" FOREIGN KEY ("myludo_image_id") REFERENCES "public"."medias"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "ludotheque" ADD CONSTRAINT "ludotheque_seo_image_id_medias_id_fk" FOREIGN KEY ("seo_image_id") REFERENCES "public"."medias"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_ludotheque_v_version_jeux" ADD CONSTRAINT "_ludotheque_v_version_jeux_image_id_medias_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."medias"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_ludotheque_v_version_jeux" ADD CONSTRAINT "_ludotheque_v_version_jeux_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_ludotheque_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_ludotheque_v" ADD CONSTRAINT "_ludotheque_v_version_myludo_image_id_medias_id_fk" FOREIGN KEY ("version_myludo_image_id") REFERENCES "public"."medias"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_ludotheque_v" ADD CONSTRAINT "_ludotheque_v_version_seo_image_id_medias_id_fk" FOREIGN KEY ("version_seo_image_id") REFERENCES "public"."medias"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "reservation" ADD CONSTRAINT "reservation_image_id_medias_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."medias"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "reservation" ADD CONSTRAINT "reservation_seo_image_id_medias_id_fk" FOREIGN KEY ("seo_image_id") REFERENCES "public"."medias"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_reservation_v" ADD CONSTRAINT "_reservation_v_version_image_id_medias_id_fk" FOREIGN KEY ("version_image_id") REFERENCES "public"."medias"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_reservation_v" ADD CONSTRAINT "_reservation_v_version_seo_image_id_medias_id_fk" FOREIGN KEY ("version_seo_image_id") REFERENCES "public"."medias"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "contact" ADD CONSTRAINT "contact_image_id_medias_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."medias"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "contact" ADD CONSTRAINT "contact_plan_id_medias_id_fk" FOREIGN KEY ("plan_id") REFERENCES "public"."medias"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "contact" ADD CONSTRAINT "contact_seo_image_id_medias_id_fk" FOREIGN KEY ("seo_image_id") REFERENCES "public"."medias"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_contact_v" ADD CONSTRAINT "_contact_v_version_image_id_medias_id_fk" FOREIGN KEY ("version_image_id") REFERENCES "public"."medias"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_contact_v" ADD CONSTRAINT "_contact_v_version_plan_id_medias_id_fk" FOREIGN KEY ("version_plan_id") REFERENCES "public"."medias"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_contact_v" ADD CONSTRAINT "_contact_v_version_seo_image_id_medias_id_fk" FOREIGN KEY ("version_seo_image_id") REFERENCES "public"."medias"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "qui_sommes_nous_chapitres" ADD CONSTRAINT "qui_sommes_nous_chapitres_image_id_medias_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."medias"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "qui_sommes_nous_chapitres" ADD CONSTRAINT "qui_sommes_nous_chapitres_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."qui_sommes_nous"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "qui_sommes_nous" ADD CONSTRAINT "qui_sommes_nous_image_id_medias_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."medias"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "qui_sommes_nous" ADD CONSTRAINT "qui_sommes_nous_seo_image_id_medias_id_fk" FOREIGN KEY ("seo_image_id") REFERENCES "public"."medias"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_qui_sommes_nous_v_version_chapitres" ADD CONSTRAINT "_qui_sommes_nous_v_version_chapitres_image_id_medias_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."medias"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_qui_sommes_nous_v_version_chapitres" ADD CONSTRAINT "_qui_sommes_nous_v_version_chapitres_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_qui_sommes_nous_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_qui_sommes_nous_v" ADD CONSTRAINT "_qui_sommes_nous_v_version_image_id_medias_id_fk" FOREIGN KEY ("version_image_id") REFERENCES "public"."medias"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_qui_sommes_nous_v" ADD CONSTRAINT "_qui_sommes_nous_v_version_seo_image_id_medias_id_fk" FOREIGN KEY ("version_seo_image_id") REFERENCES "public"."medias"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "mentions_legales" ADD CONSTRAINT "mentions_legales_seo_image_id_medias_id_fk" FOREIGN KEY ("seo_image_id") REFERENCES "public"."medias"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_mentions_legales_v" ADD CONSTRAINT "_mentions_legales_v_version_seo_image_id_medias_id_fk" FOREIGN KEY ("version_seo_image_id") REFERENCES "public"."medias"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "site_menu" ADD CONSTRAINT "site_menu_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."site"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "site_pied_liens" ADD CONSTRAINT "site_pied_liens_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."site_pied"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "site_pied" ADD CONSTRAINT "site_pied_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."site"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "site" ADD CONSTRAINT "site_seo_image_id_medias_id_fk" FOREIGN KEY ("seo_image_id") REFERENCES "public"."medias"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_site_v_version_menu" ADD CONSTRAINT "_site_v_version_menu_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_site_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_site_v_version_pied_liens" ADD CONSTRAINT "_site_v_version_pied_liens_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_site_v_version_pied"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_site_v_version_pied" ADD CONSTRAINT "_site_v_version_pied_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_site_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_site_v" ADD CONSTRAINT "_site_v_version_seo_image_id_medias_id_fk" FOREIGN KEY ("version_seo_image_id") REFERENCES "public"."medias"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "evenements_date_idx" ON "evenements" USING btree ("date");
  CREATE INDEX "evenements_affiche_idx" ON "evenements" USING btree ("affiche_id");
  CREATE UNIQUE INDEX "evenements_adresse_idx" ON "evenements" USING btree ("adresse");
  CREATE INDEX "evenements_ancien_id_idx" ON "evenements" USING btree ("ancien_id");
  CREATE INDEX "evenements_updated_at_idx" ON "evenements" USING btree ("updated_at");
  CREATE INDEX "evenements_created_at_idx" ON "evenements" USING btree ("created_at");
  CREATE INDEX "evenements_deleted_at_idx" ON "evenements" USING btree ("deleted_at");
  CREATE INDEX "evenements__status_idx" ON "evenements" USING btree ("_status");
  CREATE INDEX "_evenements_v_parent_idx" ON "_evenements_v" USING btree ("parent_id");
  CREATE INDEX "_evenements_v_version_version_date_idx" ON "_evenements_v" USING btree ("version_date");
  CREATE INDEX "_evenements_v_version_version_affiche_idx" ON "_evenements_v" USING btree ("version_affiche_id");
  CREATE INDEX "_evenements_v_version_version_adresse_idx" ON "_evenements_v" USING btree ("version_adresse");
  CREATE INDEX "_evenements_v_version_version_ancien_id_idx" ON "_evenements_v" USING btree ("version_ancien_id");
  CREATE INDEX "_evenements_v_version_version_updated_at_idx" ON "_evenements_v" USING btree ("version_updated_at");
  CREATE INDEX "_evenements_v_version_version_created_at_idx" ON "_evenements_v" USING btree ("version_created_at");
  CREATE INDEX "_evenements_v_version_version_deleted_at_idx" ON "_evenements_v" USING btree ("version_deleted_at");
  CREATE INDEX "_evenements_v_version_version__status_idx" ON "_evenements_v" USING btree ("version__status");
  CREATE INDEX "_evenements_v_created_at_idx" ON "_evenements_v" USING btree ("created_at");
  CREATE INDEX "_evenements_v_updated_at_idx" ON "_evenements_v" USING btree ("updated_at");
  CREATE INDEX "_evenements_v_latest_idx" ON "_evenements_v" USING btree ("latest");
  CREATE INDEX "_evenements_v_autosave_idx" ON "_evenements_v" USING btree ("autosave");
  CREATE INDEX "produits_rayon_idx" ON "produits" USING btree ("rayon");
  CREATE INDEX "produits_image_idx" ON "produits" USING btree ("image_id");
  CREATE INDEX "produits_ordre_idx" ON "produits" USING btree ("ordre");
  CREATE INDEX "produits_ancien_id_idx" ON "produits" USING btree ("ancien_id");
  CREATE INDEX "produits_updated_at_idx" ON "produits" USING btree ("updated_at");
  CREATE INDEX "produits_created_at_idx" ON "produits" USING btree ("created_at");
  CREATE INDEX "produits_deleted_at_idx" ON "produits" USING btree ("deleted_at");
  CREATE INDEX "_produits_v_parent_idx" ON "_produits_v" USING btree ("parent_id");
  CREATE INDEX "_produits_v_version_version_rayon_idx" ON "_produits_v" USING btree ("version_rayon");
  CREATE INDEX "_produits_v_version_version_image_idx" ON "_produits_v" USING btree ("version_image_id");
  CREATE INDEX "_produits_v_version_version_ordre_idx" ON "_produits_v" USING btree ("version_ordre");
  CREATE INDEX "_produits_v_version_version_ancien_id_idx" ON "_produits_v" USING btree ("version_ancien_id");
  CREATE INDEX "_produits_v_version_version_updated_at_idx" ON "_produits_v" USING btree ("version_updated_at");
  CREATE INDEX "_produits_v_version_version_created_at_idx" ON "_produits_v" USING btree ("version_created_at");
  CREATE INDEX "_produits_v_version_version_deleted_at_idx" ON "_produits_v" USING btree ("version_deleted_at");
  CREATE INDEX "_produits_v_created_at_idx" ON "_produits_v" USING btree ("created_at");
  CREATE INDEX "_produits_v_updated_at_idx" ON "_produits_v" USING btree ("updated_at");
  CREATE INDEX "medias_ancien_id_idx" ON "medias" USING btree ("ancien_id");
  CREATE INDEX "medias_updated_at_idx" ON "medias" USING btree ("updated_at");
  CREATE INDEX "medias_created_at_idx" ON "medias" USING btree ("created_at");
  CREATE INDEX "medias_deleted_at_idx" ON "medias" USING btree ("deleted_at");
  CREATE UNIQUE INDEX "medias_filename_idx" ON "medias" USING btree ("filename");
  CREATE INDEX "medias_sizes_vignette_sizes_vignette_filename_idx" ON "medias" USING btree ("sizes_vignette_filename");
  CREATE INDEX "medias_sizes_partage_sizes_partage_filename_idx" ON "medias" USING btree ("sizes_partage_filename");
  CREATE INDEX "equipe_sessions_order_idx" ON "equipe_sessions" USING btree ("_order");
  CREATE INDEX "equipe_sessions_parent_id_idx" ON "equipe_sessions" USING btree ("_parent_id");
  CREATE INDEX "equipe_updated_at_idx" ON "equipe" USING btree ("updated_at");
  CREATE INDEX "equipe_created_at_idx" ON "equipe" USING btree ("created_at");
  CREATE UNIQUE INDEX "equipe_email_idx" ON "equipe" USING btree ("email");
  CREATE UNIQUE INDEX "payload_kv_key_idx" ON "payload_kv" USING btree ("key");
  CREATE INDEX "payload_locked_documents_global_slug_idx" ON "payload_locked_documents" USING btree ("global_slug");
  CREATE INDEX "payload_locked_documents_updated_at_idx" ON "payload_locked_documents" USING btree ("updated_at");
  CREATE INDEX "payload_locked_documents_created_at_idx" ON "payload_locked_documents" USING btree ("created_at");
  CREATE INDEX "payload_locked_documents_rels_order_idx" ON "payload_locked_documents_rels" USING btree ("order");
  CREATE INDEX "payload_locked_documents_rels_parent_idx" ON "payload_locked_documents_rels" USING btree ("parent_id");
  CREATE INDEX "payload_locked_documents_rels_path_idx" ON "payload_locked_documents_rels" USING btree ("path");
  CREATE INDEX "payload_locked_documents_rels_medias_id_idx" ON "payload_locked_documents_rels" USING btree ("medias_id");
  CREATE INDEX "payload_locked_documents_rels_equipe_id_idx" ON "payload_locked_documents_rels" USING btree ("equipe_id");
  CREATE INDEX "payload_preferences_key_idx" ON "payload_preferences" USING btree ("key");
  CREATE INDEX "payload_preferences_updated_at_idx" ON "payload_preferences" USING btree ("updated_at");
  CREATE INDEX "payload_preferences_created_at_idx" ON "payload_preferences" USING btree ("created_at");
  CREATE INDEX "payload_preferences_rels_order_idx" ON "payload_preferences_rels" USING btree ("order");
  CREATE INDEX "payload_preferences_rels_parent_idx" ON "payload_preferences_rels" USING btree ("parent_id");
  CREATE INDEX "payload_preferences_rels_path_idx" ON "payload_preferences_rels" USING btree ("path");
  CREATE INDEX "payload_preferences_rels_equipe_id_idx" ON "payload_preferences_rels" USING btree ("equipe_id");
  CREATE INDEX "payload_migrations_updated_at_idx" ON "payload_migrations" USING btree ("updated_at");
  CREATE INDEX "payload_migrations_created_at_idx" ON "payload_migrations" USING btree ("created_at");
  CREATE INDEX "pratique_exceptions_order_idx" ON "pratique_exceptions" USING btree ("_order");
  CREATE INDEX "pratique_exceptions_parent_id_idx" ON "pratique_exceptions" USING btree ("_parent_id");
  CREATE INDEX "_pratique_v_version_exceptions_order_idx" ON "_pratique_v_version_exceptions" USING btree ("_order");
  CREATE INDEX "_pratique_v_version_exceptions_parent_id_idx" ON "_pratique_v_version_exceptions" USING btree ("_parent_id");
  CREATE INDEX "_pratique_v_created_at_idx" ON "_pratique_v" USING btree ("created_at");
  CREATE INDEX "_pratique_v_updated_at_idx" ON "_pratique_v" USING btree ("updated_at");
  CREATE INDEX "battle_cocktails_gauche_gauche_image_idx" ON "battle_cocktails" USING btree ("gauche_image_id");
  CREATE INDEX "battle_cocktails_droite_droite_image_idx" ON "battle_cocktails" USING btree ("droite_image_id");
  CREATE INDEX "battle_cocktails_seo_image_idx" ON "battle_cocktails" USING btree ("seo_image_id");
  CREATE INDEX "_battle_cocktails_v_version_gauche_version_gauche_image_idx" ON "_battle_cocktails_v" USING btree ("version_gauche_image_id");
  CREATE INDEX "_battle_cocktails_v_version_droite_version_droite_image_idx" ON "_battle_cocktails_v" USING btree ("version_droite_image_id");
  CREATE INDEX "_battle_cocktails_v_version_version_seo_image_idx" ON "_battle_cocktails_v" USING btree ("version_seo_image_id");
  CREATE INDEX "_battle_cocktails_v_created_at_idx" ON "_battle_cocktails_v" USING btree ("created_at");
  CREATE INDEX "_battle_cocktails_v_updated_at_idx" ON "_battle_cocktails_v" USING btree ("updated_at");
  CREATE INDEX "battle_mocktails_gauche_gauche_image_idx" ON "battle_mocktails" USING btree ("gauche_image_id");
  CREATE INDEX "battle_mocktails_droite_droite_image_idx" ON "battle_mocktails" USING btree ("droite_image_id");
  CREATE INDEX "battle_mocktails_seo_image_idx" ON "battle_mocktails" USING btree ("seo_image_id");
  CREATE INDEX "_battle_mocktails_v_version_gauche_version_gauche_image_idx" ON "_battle_mocktails_v" USING btree ("version_gauche_image_id");
  CREATE INDEX "_battle_mocktails_v_version_droite_version_droite_image_idx" ON "_battle_mocktails_v" USING btree ("version_droite_image_id");
  CREATE INDEX "_battle_mocktails_v_version_version_seo_image_idx" ON "_battle_mocktails_v" USING btree ("version_seo_image_id");
  CREATE INDEX "_battle_mocktails_v_created_at_idx" ON "_battle_mocktails_v" USING btree ("created_at");
  CREATE INDEX "_battle_mocktails_v_updated_at_idx" ON "_battle_mocktails_v" USING btree ("updated_at");
  CREATE INDEX "accueil_histoire_histoire_image_idx" ON "accueil" USING btree ("histoire_image_id");
  CREATE INDEX "accueil_venue_venue_image_idx" ON "accueil" USING btree ("venue_image_id");
  CREATE INDEX "accueil_seo_image_idx" ON "accueil" USING btree ("seo_image_id");
  CREATE INDEX "accueil__status_idx" ON "accueil" USING btree ("_status");
  CREATE INDEX "_accueil_v_version_histoire_version_histoire_image_idx" ON "_accueil_v" USING btree ("version_histoire_image_id");
  CREATE INDEX "_accueil_v_version_venue_version_venue_image_idx" ON "_accueil_v" USING btree ("version_venue_image_id");
  CREATE INDEX "_accueil_v_version_version_seo_image_idx" ON "_accueil_v" USING btree ("version_seo_image_id");
  CREATE INDEX "_accueil_v_version_version__status_idx" ON "_accueil_v" USING btree ("version__status");
  CREATE INDEX "_accueil_v_created_at_idx" ON "_accueil_v" USING btree ("created_at");
  CREATE INDEX "_accueil_v_updated_at_idx" ON "_accueil_v" USING btree ("updated_at");
  CREATE INDEX "_accueil_v_latest_idx" ON "_accueil_v" USING btree ("latest");
  CREATE INDEX "_accueil_v_autosave_idx" ON "_accueil_v" USING btree ("autosave");
  CREATE INDEX "agenda_seo_image_idx" ON "agenda" USING btree ("seo_image_id");
  CREATE INDEX "agenda__status_idx" ON "agenda" USING btree ("_status");
  CREATE INDEX "_agenda_v_version_version_seo_image_idx" ON "_agenda_v" USING btree ("version_seo_image_id");
  CREATE INDEX "_agenda_v_version_version__status_idx" ON "_agenda_v" USING btree ("version__status");
  CREATE INDEX "_agenda_v_created_at_idx" ON "_agenda_v" USING btree ("created_at");
  CREATE INDEX "_agenda_v_updated_at_idx" ON "_agenda_v" USING btree ("updated_at");
  CREATE INDEX "_agenda_v_latest_idx" ON "_agenda_v" USING btree ("latest");
  CREATE INDEX "_agenda_v_autosave_idx" ON "_agenda_v" USING btree ("autosave");
  CREATE INDEX "la_carte_seo_image_idx" ON "la_carte" USING btree ("seo_image_id");
  CREATE INDEX "la_carte__status_idx" ON "la_carte" USING btree ("_status");
  CREATE INDEX "_la_carte_v_version_version_seo_image_idx" ON "_la_carte_v" USING btree ("version_seo_image_id");
  CREATE INDEX "_la_carte_v_version_version__status_idx" ON "_la_carte_v" USING btree ("version__status");
  CREATE INDEX "_la_carte_v_created_at_idx" ON "_la_carte_v" USING btree ("created_at");
  CREATE INDEX "_la_carte_v_updated_at_idx" ON "_la_carte_v" USING btree ("updated_at");
  CREATE INDEX "_la_carte_v_latest_idx" ON "_la_carte_v" USING btree ("latest");
  CREATE INDEX "_la_carte_v_autosave_idx" ON "_la_carte_v" USING btree ("autosave");
  CREATE INDEX "ludotheque_jeux_order_idx" ON "ludotheque_jeux" USING btree ("_order");
  CREATE INDEX "ludotheque_jeux_parent_id_idx" ON "ludotheque_jeux" USING btree ("_parent_id");
  CREATE INDEX "ludotheque_jeux_image_idx" ON "ludotheque_jeux" USING btree ("image_id");
  CREATE INDEX "ludotheque_myludo_myludo_image_idx" ON "ludotheque" USING btree ("myludo_image_id");
  CREATE INDEX "ludotheque_seo_image_idx" ON "ludotheque" USING btree ("seo_image_id");
  CREATE INDEX "ludotheque__status_idx" ON "ludotheque" USING btree ("_status");
  CREATE INDEX "_ludotheque_v_version_jeux_order_idx" ON "_ludotheque_v_version_jeux" USING btree ("_order");
  CREATE INDEX "_ludotheque_v_version_jeux_parent_id_idx" ON "_ludotheque_v_version_jeux" USING btree ("_parent_id");
  CREATE INDEX "_ludotheque_v_version_jeux_image_idx" ON "_ludotheque_v_version_jeux" USING btree ("image_id");
  CREATE INDEX "_ludotheque_v_version_myludo_version_myludo_image_idx" ON "_ludotheque_v" USING btree ("version_myludo_image_id");
  CREATE INDEX "_ludotheque_v_version_version_seo_image_idx" ON "_ludotheque_v" USING btree ("version_seo_image_id");
  CREATE INDEX "_ludotheque_v_version_version__status_idx" ON "_ludotheque_v" USING btree ("version__status");
  CREATE INDEX "_ludotheque_v_created_at_idx" ON "_ludotheque_v" USING btree ("created_at");
  CREATE INDEX "_ludotheque_v_updated_at_idx" ON "_ludotheque_v" USING btree ("updated_at");
  CREATE INDEX "_ludotheque_v_latest_idx" ON "_ludotheque_v" USING btree ("latest");
  CREATE INDEX "_ludotheque_v_autosave_idx" ON "_ludotheque_v" USING btree ("autosave");
  CREATE INDEX "reservation_image_idx" ON "reservation" USING btree ("image_id");
  CREATE INDEX "reservation_seo_image_idx" ON "reservation" USING btree ("seo_image_id");
  CREATE INDEX "reservation__status_idx" ON "reservation" USING btree ("_status");
  CREATE INDEX "_reservation_v_version_version_image_idx" ON "_reservation_v" USING btree ("version_image_id");
  CREATE INDEX "_reservation_v_version_version_seo_image_idx" ON "_reservation_v" USING btree ("version_seo_image_id");
  CREATE INDEX "_reservation_v_version_version__status_idx" ON "_reservation_v" USING btree ("version__status");
  CREATE INDEX "_reservation_v_created_at_idx" ON "_reservation_v" USING btree ("created_at");
  CREATE INDEX "_reservation_v_updated_at_idx" ON "_reservation_v" USING btree ("updated_at");
  CREATE INDEX "_reservation_v_latest_idx" ON "_reservation_v" USING btree ("latest");
  CREATE INDEX "_reservation_v_autosave_idx" ON "_reservation_v" USING btree ("autosave");
  CREATE INDEX "contact_image_idx" ON "contact" USING btree ("image_id");
  CREATE INDEX "contact_plan_idx" ON "contact" USING btree ("plan_id");
  CREATE INDEX "contact_seo_image_idx" ON "contact" USING btree ("seo_image_id");
  CREATE INDEX "contact__status_idx" ON "contact" USING btree ("_status");
  CREATE INDEX "_contact_v_version_version_image_idx" ON "_contact_v" USING btree ("version_image_id");
  CREATE INDEX "_contact_v_version_version_plan_idx" ON "_contact_v" USING btree ("version_plan_id");
  CREATE INDEX "_contact_v_version_version_seo_image_idx" ON "_contact_v" USING btree ("version_seo_image_id");
  CREATE INDEX "_contact_v_version_version__status_idx" ON "_contact_v" USING btree ("version__status");
  CREATE INDEX "_contact_v_created_at_idx" ON "_contact_v" USING btree ("created_at");
  CREATE INDEX "_contact_v_updated_at_idx" ON "_contact_v" USING btree ("updated_at");
  CREATE INDEX "_contact_v_latest_idx" ON "_contact_v" USING btree ("latest");
  CREATE INDEX "_contact_v_autosave_idx" ON "_contact_v" USING btree ("autosave");
  CREATE INDEX "qui_sommes_nous_chapitres_order_idx" ON "qui_sommes_nous_chapitres" USING btree ("_order");
  CREATE INDEX "qui_sommes_nous_chapitres_parent_id_idx" ON "qui_sommes_nous_chapitres" USING btree ("_parent_id");
  CREATE INDEX "qui_sommes_nous_chapitres_image_idx" ON "qui_sommes_nous_chapitres" USING btree ("image_id");
  CREATE INDEX "qui_sommes_nous_image_idx" ON "qui_sommes_nous" USING btree ("image_id");
  CREATE INDEX "qui_sommes_nous_seo_image_idx" ON "qui_sommes_nous" USING btree ("seo_image_id");
  CREATE INDEX "qui_sommes_nous__status_idx" ON "qui_sommes_nous" USING btree ("_status");
  CREATE INDEX "_qui_sommes_nous_v_version_chapitres_order_idx" ON "_qui_sommes_nous_v_version_chapitres" USING btree ("_order");
  CREATE INDEX "_qui_sommes_nous_v_version_chapitres_parent_id_idx" ON "_qui_sommes_nous_v_version_chapitres" USING btree ("_parent_id");
  CREATE INDEX "_qui_sommes_nous_v_version_chapitres_image_idx" ON "_qui_sommes_nous_v_version_chapitres" USING btree ("image_id");
  CREATE INDEX "_qui_sommes_nous_v_version_version_image_idx" ON "_qui_sommes_nous_v" USING btree ("version_image_id");
  CREATE INDEX "_qui_sommes_nous_v_version_version_seo_image_idx" ON "_qui_sommes_nous_v" USING btree ("version_seo_image_id");
  CREATE INDEX "_qui_sommes_nous_v_version_version__status_idx" ON "_qui_sommes_nous_v" USING btree ("version__status");
  CREATE INDEX "_qui_sommes_nous_v_created_at_idx" ON "_qui_sommes_nous_v" USING btree ("created_at");
  CREATE INDEX "_qui_sommes_nous_v_updated_at_idx" ON "_qui_sommes_nous_v" USING btree ("updated_at");
  CREATE INDEX "_qui_sommes_nous_v_latest_idx" ON "_qui_sommes_nous_v" USING btree ("latest");
  CREATE INDEX "_qui_sommes_nous_v_autosave_idx" ON "_qui_sommes_nous_v" USING btree ("autosave");
  CREATE INDEX "mentions_legales_seo_image_idx" ON "mentions_legales" USING btree ("seo_image_id");
  CREATE INDEX "mentions_legales__status_idx" ON "mentions_legales" USING btree ("_status");
  CREATE INDEX "_mentions_legales_v_version_version_seo_image_idx" ON "_mentions_legales_v" USING btree ("version_seo_image_id");
  CREATE INDEX "_mentions_legales_v_version_version__status_idx" ON "_mentions_legales_v" USING btree ("version__status");
  CREATE INDEX "_mentions_legales_v_created_at_idx" ON "_mentions_legales_v" USING btree ("created_at");
  CREATE INDEX "_mentions_legales_v_updated_at_idx" ON "_mentions_legales_v" USING btree ("updated_at");
  CREATE INDEX "_mentions_legales_v_latest_idx" ON "_mentions_legales_v" USING btree ("latest");
  CREATE INDEX "_mentions_legales_v_autosave_idx" ON "_mentions_legales_v" USING btree ("autosave");
  CREATE INDEX "site_menu_order_idx" ON "site_menu" USING btree ("_order");
  CREATE INDEX "site_menu_parent_id_idx" ON "site_menu" USING btree ("_parent_id");
  CREATE INDEX "site_pied_liens_order_idx" ON "site_pied_liens" USING btree ("_order");
  CREATE INDEX "site_pied_liens_parent_id_idx" ON "site_pied_liens" USING btree ("_parent_id");
  CREATE INDEX "site_pied_order_idx" ON "site_pied" USING btree ("_order");
  CREATE INDEX "site_pied_parent_id_idx" ON "site_pied" USING btree ("_parent_id");
  CREATE INDEX "site_seo_image_idx" ON "site" USING btree ("seo_image_id");
  CREATE INDEX "site__status_idx" ON "site" USING btree ("_status");
  CREATE INDEX "_site_v_version_menu_order_idx" ON "_site_v_version_menu" USING btree ("_order");
  CREATE INDEX "_site_v_version_menu_parent_id_idx" ON "_site_v_version_menu" USING btree ("_parent_id");
  CREATE INDEX "_site_v_version_pied_liens_order_idx" ON "_site_v_version_pied_liens" USING btree ("_order");
  CREATE INDEX "_site_v_version_pied_liens_parent_id_idx" ON "_site_v_version_pied_liens" USING btree ("_parent_id");
  CREATE INDEX "_site_v_version_pied_order_idx" ON "_site_v_version_pied" USING btree ("_order");
  CREATE INDEX "_site_v_version_pied_parent_id_idx" ON "_site_v_version_pied" USING btree ("_parent_id");
  CREATE INDEX "_site_v_version_version_seo_image_idx" ON "_site_v" USING btree ("version_seo_image_id");
  CREATE INDEX "_site_v_version_version__status_idx" ON "_site_v" USING btree ("version__status");
  CREATE INDEX "_site_v_created_at_idx" ON "_site_v" USING btree ("created_at");
  CREATE INDEX "_site_v_updated_at_idx" ON "_site_v" USING btree ("updated_at");
  CREATE INDEX "_site_v_latest_idx" ON "_site_v" USING btree ("latest");
  CREATE INDEX "_site_v_autosave_idx" ON "_site_v" USING btree ("autosave");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "evenements" CASCADE;
  DROP TABLE "_evenements_v" CASCADE;
  DROP TABLE "produits" CASCADE;
  DROP TABLE "_produits_v" CASCADE;
  DROP TABLE "medias" CASCADE;
  DROP TABLE "equipe_sessions" CASCADE;
  DROP TABLE "equipe" CASCADE;
  DROP TABLE "payload_kv" CASCADE;
  DROP TABLE "payload_locked_documents" CASCADE;
  DROP TABLE "payload_locked_documents_rels" CASCADE;
  DROP TABLE "payload_preferences" CASCADE;
  DROP TABLE "payload_preferences_rels" CASCADE;
  DROP TABLE "payload_migrations" CASCADE;
  DROP TABLE "pratique_exceptions" CASCADE;
  DROP TABLE "pratique" CASCADE;
  DROP TABLE "_pratique_v_version_exceptions" CASCADE;
  DROP TABLE "_pratique_v" CASCADE;
  DROP TABLE "battle_cocktails" CASCADE;
  DROP TABLE "_battle_cocktails_v" CASCADE;
  DROP TABLE "battle_mocktails" CASCADE;
  DROP TABLE "_battle_mocktails_v" CASCADE;
  DROP TABLE "accueil" CASCADE;
  DROP TABLE "_accueil_v" CASCADE;
  DROP TABLE "agenda" CASCADE;
  DROP TABLE "_agenda_v" CASCADE;
  DROP TABLE "la_carte" CASCADE;
  DROP TABLE "_la_carte_v" CASCADE;
  DROP TABLE "ludotheque_jeux" CASCADE;
  DROP TABLE "ludotheque" CASCADE;
  DROP TABLE "_ludotheque_v_version_jeux" CASCADE;
  DROP TABLE "_ludotheque_v" CASCADE;
  DROP TABLE "reservation" CASCADE;
  DROP TABLE "_reservation_v" CASCADE;
  DROP TABLE "contact" CASCADE;
  DROP TABLE "_contact_v" CASCADE;
  DROP TABLE "qui_sommes_nous_chapitres" CASCADE;
  DROP TABLE "qui_sommes_nous" CASCADE;
  DROP TABLE "_qui_sommes_nous_v_version_chapitres" CASCADE;
  DROP TABLE "_qui_sommes_nous_v" CASCADE;
  DROP TABLE "mentions_legales" CASCADE;
  DROP TABLE "_mentions_legales_v" CASCADE;
  DROP TABLE "site_menu" CASCADE;
  DROP TABLE "site_pied_liens" CASCADE;
  DROP TABLE "site_pied" CASCADE;
  DROP TABLE "site" CASCADE;
  DROP TABLE "_site_v_version_menu" CASCADE;
  DROP TABLE "_site_v_version_pied_liens" CASCADE;
  DROP TABLE "_site_v_version_pied" CASCADE;
  DROP TABLE "_site_v" CASCADE;
  DROP TYPE "public"."enum_evenements_genre";
  DROP TYPE "public"."enum_evenements_status";
  DROP TYPE "public"."enum__evenements_v_version_genre";
  DROP TYPE "public"."enum__evenements_v_version_status";
  DROP TYPE "public"."enum_produits_rayon";
  DROP TYPE "public"."enum__produits_v_version_rayon";
  DROP TYPE "public"."enum_accueil_status";
  DROP TYPE "public"."enum__accueil_v_version_status";
  DROP TYPE "public"."enum_agenda_status";
  DROP TYPE "public"."enum__agenda_v_version_status";
  DROP TYPE "public"."enum_la_carte_status";
  DROP TYPE "public"."enum__la_carte_v_version_status";
  DROP TYPE "public"."enum_ludotheque_status";
  DROP TYPE "public"."enum__ludotheque_v_version_status";
  DROP TYPE "public"."enum_reservation_status";
  DROP TYPE "public"."enum__reservation_v_version_status";
  DROP TYPE "public"."enum_contact_status";
  DROP TYPE "public"."enum__contact_v_version_status";
  DROP TYPE "public"."enum_qui_sommes_nous_status";
  DROP TYPE "public"."enum__qui_sommes_nous_v_version_status";
  DROP TYPE "public"."enum_mentions_legales_status";
  DROP TYPE "public"."enum__mentions_legales_v_version_status";
  DROP TYPE "public"."enum_site_status";
  DROP TYPE "public"."enum__site_v_version_status";`)
}
