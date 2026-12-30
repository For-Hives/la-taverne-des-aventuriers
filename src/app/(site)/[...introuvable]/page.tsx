import { notFound } from 'next/navigation'

/** Toute adresse qui ne mène nulle part : la page « introuvable » du site (app/(site)/not-found.tsx). */
export default function Introuvable() {
	notFound()
}
