// Countries for the flags on the leaderboards. Names come from the browser in the current language.
import { getLang } from './i18n.js';

export const COUNTRIES = 'AD AE AF AG AI AL AM AO AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GT GU GW GY HK HN HR HT HU ID IE IL IM IN IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS XK YE YT ZA ZM ZW'.split(' ');
export const isCountry = (c) => typeof c === 'string' && COUNTRIES.includes(c);

const names = {};
export function countryName(code) {
  const lang = getLang();
  try {
    if (!names[lang]) names[lang] = new Intl.DisplayNames([lang], { type: 'region' });
    return names[lang].of(code) || code;
  } catch { return code; }
}

/** A flag picture (emoji flags do not show on Windows, so small images are used). */
export function flag(code, cls = '') {
  if (!isCountry(code)) return '';
  const c = code.toLowerCase();
  // If the flag picture cannot load (offline, blocked), show the emoji flag instead of a broken image.
  const emoji = String.fromCodePoint(...[...code.toUpperCase()].map((ch) => 127397 + ch.charCodeAt(0)));
  return `<img class="flag ${cls}" src="https://flagcdn.com/w40/${c}.png" srcset="https://flagcdn.com/w80/${c}.png 2x" width="24" height="18" alt="${code}" title="${countryName(code)}" loading="lazy" onerror="this.replaceWith(document.createTextNode('${emoji}'))">`;
}

/** A first guess from the browser's language, for example vi-VN -> VN, fi-FI -> FI, vi -> VN. */
export function guessCountry() {
  const tags = (navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || '']);
  for (const tag of tags) {
    const region = String(tag).split('-')[1];
    if (region && isCountry(region.toUpperCase())) return region.toUpperCase();
  }
  const base = String(tags[0] || '').toLowerCase().slice(0, 2);
  return { vi: 'VN', fi: 'FI', sv: 'SE', de: 'DE', fr: 'FR', ja: 'JP', ko: 'KR', zh: 'CN' }[base] || null;
}
