import type { Access } from 'payload'

/** Une image s'affiche pour tous ; leur liste, où figurent les affiches des soirées pas encore annoncées, non. */
export const imageSeule: Access = ({ isReadingStaticFile, req }) => Boolean(req.user) || Boolean(isReadingStaticFile)
/**
 * Le reste ne se lit et ne se change qu'une fois connecté. Le site, lui, passe par l'API locale (src/lib/cms.ts), qui ne
 * demande pas d'accès : un brouillon n'est donc jamais lisible de l'extérieur.
 */
export const equipe: Access = ({ req }) => Boolean(req.user)
