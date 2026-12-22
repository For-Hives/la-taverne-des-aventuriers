'use client'

import { useEffect, useState } from 'react'

import { getNavBarData, type NavBarData } from '@/app/actions/services/getNavData.service'
import RiveAnimation from '@/components/animation/RiveAnimation'
import Navbar from '@/components/Global/Navbar.component'
import MobileNavbar from '@/components/Global/NavbarMobile.component'

export default function Home() {
	// Menu vide au départ : le décor et le logo, lien vers l'accueil, s'affichent sans attendre PocketBase.
	const [dataNavbar, setDataNavbar] = useState<NavBarData>([])

	useEffect(() => {
		// Si PocketBase ne répond pas, la page reste utilisable sans les entrées du menu.
		getNavBarData()
			.then(setDataNavbar)
			.catch(() => {})
	}, [])

	return (
		<div
			className="relative flex h-screen w-full flex-col items-center justify-center overflow-hidden bg-cover bg-center"
			style={{ backgroundImage: "url('/assets/images/bg_notfound.webp')" }}
		>
			<Navbar navItems={dataNavbar} />
			<MobileNavbar navItems={dataNavbar} />

			{/* Animation Rive */}
			<RiveAnimation />
		</div>
	)
}
