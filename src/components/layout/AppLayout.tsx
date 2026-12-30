import { useRouter } from "next/router";
import { useSession } from "next-auth/react";
import { useMediaQuery } from "../../../utils/useWindowWidth";
import { DialogPasswordRemoved } from "../../features/auth/DialogPasswordRemoved";
import { AppBar } from "../appBar/AppBar";
import { NavBar } from "../navBar/NavBar";
import { SeoRobotsMeta } from "../seo/SeoRobotsMeta";
import { SiteFooter } from "./SiteFooter";

export default function AppLayout({ children }: { children: React.ReactNode }) {
	const session = useSession();
	const router = useRouter();
	const isSm = useMediaQuery("(min-width: 640px)");

	/** Page print Browserless : CV seul, sans chrome site. */
	const isPrintRoute = router.pathname.startsWith("/render");

	if (isPrintRoute) {
		return (
			<>
				<SeoRobotsMeta />
				{children}
			</>
		);
	}

	return (
		<div className="flex min-h-screen flex-col">
			<SeoRobotsMeta />
			<DialogPasswordRemoved />
			<div className="flex w-full flex-1">
				{session.status === "authenticated" && isSm && <NavBar />}
				{/* Marge alignée sur la largeur de la NavBar (w-16 / xl:w-20) */}
				<div
					className={`flex w-full min-w-0 flex-1 flex-col ${
						session.status === "authenticated" ? "sm:ml-16 xl:ml-20" : ""
					}`}
				>
					<AppBar />
					<div className="flex-1">{children}</div>
					<SiteFooter />
				</div>
			</div>
		</div>
	);
}
