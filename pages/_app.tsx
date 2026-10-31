import "./styles/globals.css";
import "primereact/resources/primereact.min.css";
import "primeicons/primeicons.css";
import "./assets/theme/mytheme/theme.scss";
import { trpc, trpcClient } from "../utils/trpc";
import { addLocale, PrimeReactProvider } from "primereact/api";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { AppProps } from "next/app";
import { SessionProvider } from "next-auth/react";
import AppLayout from "../src/components/layout/AppLayout";
import {
	fontAmaticSc,
	fontBricolage,
	fontCaveat,
	fontCinzel,
	fontCormorantGaramond,
	fontDancingScript,
	fontDmSans,
	fontEbGaramond,
	fontFraunces,
	fontGreatVibes,
	fontJosefinSans,
	fontMarcellus,
	fontOswald,
	fontSatisfy,
	fontShadowsIntoLight,
	fontUnbounded,
	fontYesevaOne,
	fontIbmPlexSans,
	fontInter,
	fontLato,
	fontLibreBaskerville,
	fontLora,
	fontMerriweather,
	fontMontserrat,
	fontMulish,
	fontNunitoSans,
	fontOpenSans,
	fontPlayfair,
	fontPoiretOne,
	fontPoppins,
	fontRaleway,
	fontRoboto,
	fontSourceSans,
	fontSourceSerif,
	fontSyne,
	fontWorkSans,
} from "../src/styles/cvFonts";

const queryClient = new QueryClient();

// Calendriers PrimeReact en français (mois, jours, boutons)
addLocale("fr", {
	firstDayOfWeek: 1,
	dayNames: ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"],
	dayNamesShort: ["dim", "lun", "mar", "mer", "jeu", "ven", "sam"],
	dayNamesMin: ["D", "L", "M", "M", "J", "V", "S"],
	monthNames: [
		"janvier",
		"février",
		"mars",
		"avril",
		"mai",
		"juin",
		"juillet",
		"août",
		"septembre",
		"octobre",
		"novembre",
		"décembre",
	],
	monthNamesShort: [
		"janv.",
		"févr.",
		"mars",
		"avr.",
		"mai",
		"juin",
		"juil.",
		"août",
		"sept.",
		"oct.",
		"nov.",
		"déc.",
	],
	today: "Aujourd’hui",
	clear: "Effacer",
});

const cvFontVariables = [
	fontInter.variable,
	fontPlayfair.variable,
	fontLora.variable,
	fontSourceSans.variable,
	fontOpenSans.variable,
	fontLato.variable,
	fontMontserrat.variable,
	fontRoboto.variable,
	fontMerriweather.variable,
	fontLibreBaskerville.variable,
	fontNunitoSans.variable,
	fontWorkSans.variable,
	fontRaleway.variable,
	fontDmSans.variable,
	fontEbGaramond.variable,
	fontPoppins.variable,
	fontIbmPlexSans.variable,
	fontMulish.variable,
	fontSourceSerif.variable,
	fontCormorantGaramond.variable,
	fontFraunces.variable,
	fontSyne.variable,
	fontBricolage.variable,
	fontCinzel.variable,
	fontCaveat.variable,
	fontDancingScript.variable,
	fontGreatVibes.variable,
	fontSatisfy.variable,
	fontAmaticSc.variable,
	fontShadowsIntoLight.variable,
	fontYesevaOne.variable,
	fontMarcellus.variable,
	fontJosefinSans.variable,
	fontUnbounded.variable,
	fontOswald.variable,
	fontPoiretOne.variable,
].join(" ");

export default function App({ Component, pageProps }: AppProps) {
	return (
		<PrimeReactProvider value={{ locale: "fr" }}>
			<SessionProvider session={pageProps.session}>
				<QueryClientProvider client={queryClient}>
					<trpc.Provider client={trpcClient} queryClient={queryClient}>
						<div className={cvFontVariables}>
							<AppLayout>
								<Component {...pageProps} />
							</AppLayout>
						</div>
					</trpc.Provider>
				</QueryClientProvider>
			</SessionProvider>
		</PrimeReactProvider>
	);
}
