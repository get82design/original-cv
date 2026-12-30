import { withAuth } from "next-auth/middleware";
import { NextResponse } from "next/server";

export default withAuth(
	function middleware(req) {
		const { pathname } = req.nextUrl;
		const token = req.nextauth.token;
		const isAuth = !!token && !token.deleted;
		const isAuthPage = pathname.startsWith("/login") || pathname.startsWith("/register");

		if (isAuthPage && isAuth) {
			return NextResponse.redirect(new URL("/", req.url));
		}

		if (pathname.startsWith("/admin") && token?.role !== "ADMIN") {
			return NextResponse.redirect(new URL("/", req.url));
		}

		return NextResponse.next();
	},
	{
		callbacks: {
			authorized: ({ token, req }) => {
				const { pathname } = req.nextUrl;
				const isPublic =
					pathname === "/" ||
					pathname.startsWith("/login") ||
					pathname.startsWith("/register") ||
					pathname.startsWith("/cv/0") ||
					pathname.startsWith("/modeles");
				if (isPublic) return true;
				// Compte désactivé ou en cours de suppression : retour à la connexion
				return !!token && !token.deleted;
			},
		},
	},
);

export const config = {
	matcher: [
		"/",
		"/login",
		"/register",
		"/profile",
		"/profile/:path*",
		"/cv/:path*",
		"/modeles",
		"/admin/:path*",
	],
};
