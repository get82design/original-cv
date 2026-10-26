import { austin } from "./one-column/austin";
import { denver } from "./one-column/denver";
import { eindhoven } from "./one-column/eindhoven";
import { geneva } from "./one-column/geneva";
import { helsinki } from "./one-column/helsinki";
import { kyoto } from "./one-column/kyoto";
import { nara } from "./one-column/nara";
import { oslo } from "./one-column/oslo";
import { oxford } from "./one-column/oxford";
import { portland } from "./one-column/portland";
import { reykjavik } from "./one-column/reykjavik";
import { seoul } from "./one-column/seoul";
import { shenzhen } from "./one-column/shenzhen";
import { stockholm } from "./one-column/stockholm";
import { tallinn } from "./one-column/tallinn";
import { zurich } from "./one-column/zurich";
import { accra } from "./two-columns/accra";
import { amsterdam } from "./two-columns/amsterdam";
import { antwerp } from "./two-columns/antwerp";
import { athens } from "./two-columns/athens";
import { barcelona } from "./two-columns/barcelona";
import { berlin } from "./two-columns/berlin";
import { bilbao } from "./two-columns/bilbao";
import { bogota } from "./two-columns/bogota";
import { bordeaux } from "./two-columns/bordeaux";
import { bruges } from "./two-columns/bruges";
import { brussels } from "./two-columns/brussels";
import { budapest } from "./two-columns/budapest";
import { chicago } from "./two-columns/chicago";
import { cologne } from "./two-columns/cologne";
import { copenhagen } from "./two-columns/copenhagen";
import { dublin } from "./two-columns/dublin";
import { florence } from "./two-columns/florence";
import { frankfurt } from "./two-columns/frankfurt";
import { genoa } from "./two-columns/genoa";
import { ghent } from "./two-columns/ghent";
import { glasgow } from "./two-columns/glasgow";
import { hamburg } from "./two-columns/hamburg";
import { krakow } from "./two-columns/krakow";
import { lima } from "./two-columns/lima";
import { lisbon } from "./two-columns/lisbon";
import { lyon } from "./two-columns/lyon";
import { madrid } from "./two-columns/madrid";
import { milan } from "./two-columns/milan";
import { munich } from "./two-columns/munich";
import { nairobi } from "./two-columns/nairobi";
import { naples } from "./two-columns/naples";
import { porto } from "./two-columns/porto";
import { prague } from "./two-columns/prague";
import { quito } from "./two-columns/quito";
import { rome } from "./two-columns/rome";
import { rotterdam } from "./two-columns/rotterdam";
import { santiago } from "./two-columns/santiago";
import { seattle } from "./two-columns/seattle";
import { seville } from "./two-columns/seville";
import { singapore } from "./two-columns/singapore";
import { tokyo } from "./two-columns/tokyo";
import { toronto } from "./two-columns/toronto";
import { valencia } from "./two-columns/valencia";
import { venice } from "./two-columns/venice";
import { vienna } from "./two-columns/vienna";

export const seedTemplates = [
	stockholm,
	kyoto,
	oslo,
	denver,
	seattle,
	seoul,
	geneva,
	austin,
	portland,
	tallinn,
	zurich,
	chicago,
	tokyo,
	lisbon,
	florence,
	helsinki,
	nara,
	reykjavik,
	krakow,
	shenzhen,
	eindhoven,
	oxford,
	singapore,
	toronto,
	frankfurt,
	berlin,
	hamburg,
	vienna,
	prague,
	budapest,
	madrid,
	barcelona,
	munich,
	milan,
	genoa,
	naples,
	lyon,
	bordeaux,
	amsterdam,
	rotterdam,
	dublin,
	antwerp,
	cologne,
	ghent,
	brussels,
	copenhagen,
	glasgow,
	bruges,
	porto,
	bilbao,
	valencia,
	seville,
	rome,
	athens,
	venice,
	lima,
	quito,
	accra,
	bogota,
	santiago,
	nairobi,
];

/** Templates seedés en premium (`isPremium: true`) — prix / Stripe à poser ensuite via l’admin. */
export const PREMIUM_SEED_TEMPLATE_NAMES: ReadonlySet<string> = new Set([
	valencia.name,
	seville.name,
	rome.name,
	athens.name,
	venice.name,
	lima.name,
	quito.name,
	accra.name,
	bogota.name,
	santiago.name,
	nairobi.name,
]);
