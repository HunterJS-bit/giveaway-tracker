export interface CountryFaq {
  question: string;
  answer: string;
}

export interface CountryHubConfig {
  /** Public URL slug used by /drzava/{slug}. */
  slug: string;
  /** Value stored in giveaways.country (ISO-style code used by the admin form). */
  code: string;
  /** Nominative name, e.g. "Srbija". */
  name: string;
  /** Locative used in sentences, e.g. "u Srbiji". */
  locative: string;
  /** <title> without the global brand suffix. */
  title: string;
  /** H1 on the hub page. */
  heading: string;
  /** Meta description. */
  description: string;
  icon: string;
  /** Unique country copy. Rendered as paragraphs above the feed. */
  intro: string[];
  /** Country-specific participation guidance. */
  rules: string[];
  /** Brands/operators that readers in this country will recognise. */
  brands: string[];
  faqs: CountryFaq[];
}

export const COUNTRY_HUBS: Record<string, CountryHubConfig> = {
  srbija: {
    slug: 'srbija',
    code: 'RS',
    name: 'Srbija',
    locative: 'Srbiji',
    title: 'Nagradne igre Srbija — aktuelne i proverene',
    heading: 'Aktuelne nagradne igre u Srbiji',
    description:
      'Pregled aktuelnih nagradnih igara u Srbiji — trgovinski lanci, banke, telekomi i brendovi. Proverene igre, rokovi i uslovi učešća na jednom mestu.',
    icon: '🇷🇸',
    intro: [
      'Na ovoj strani su na jednom mestu okupljene aktuelne nagradne igre u Srbiji — od kampanja velikih trgovinskih lanaca kao što su Maxi, Lidl, Idea i Roda, do akcija banaka, telekomunikacionih operatera i brendova iz svakodnevne potrošnje. Većina igara se igra preko sajta organizatora ili društvenih mreža, a mnoge zahtevaju fiskalni račun ili kupovinu određenog proizvoda.',
      'Pre učešća proveri ko može da učestvuje, da li je potreban račun, do kada igra traje i kako se biraju dobitnici. Ako tražiš isključivo igre sa fiskalnim računima, izdvojili smo ih u posebnu kategoriju, a završene kampanje možeš pogledati na dnu strane.',
    ],
    rules: [
      'Proveri da li je igra otvorena za punoletne osobe i da li je potrebna kupovina.',
      'Sačuvaj fiskalni račun ako je uslov učešća — često je potreban za prijavu.',
      'Pročitaj pravila o načinu izbora dobitnika i roku za objavu rezultata.',
    ],
    brands: ['Maxi', 'Lidl', 'Idea', 'Roda', 'dm', 'Lilly', 'mts', 'A1', 'Yettel', 'NIS'],
    faqs: [
      {
        question: 'Da li su sve nagradne igre u Srbiji besplatne?',
        answer:
          'Nisu. Neke zahtevaju kupovinu ili fiskalni račun, dok druge imaju besplatno učešće. Kod svake igre je naznačeno šta je potrebno za prijavu.',
      },
      {
        question: 'Kako da znam da je nagradna igra proverena?',
        answer:
          'Proveri organizatora, pravila i kanal prijave. Učestvuj samo preko zvaničnog sajta ili naloga brenda i nikada ne uplaćuj novac da bi „oslobodio“ nagradu.',
      },
      {
        question: 'Šta je Uzmi račun i pobedi?',
        answer:
          'To je poznata akcija u kojoj se uz fiskalni račun dobija pravo na učešće. Pravila, period trajanja i način prijave objavljuje organizator.',
      },
    ],
  },
  'bosna-i-hercegovina': {
    slug: 'bosna-i-hercegovina',
    code: 'BA',
    name: 'Bosna i Hercegovina',
    locative: 'Bosni i Hercegovini',
    title: 'Nagradne igre BiH — aktuelne i proverene',
    heading: 'Aktuelne nagradne igre u Bosni i Hercegovini',
    description:
      'Aktuelne nagradne igre u BiH: m:tel, Bingo, Konzum, HiFa Petrol i drugi. Proveri uslove učešća i rokove na jednom mestu.',
    icon: '🇧🇦',
    intro: [
      'Nagradne igre u Bosni i Hercegovini organizuju domaći trgovinski lanci, telekom operateri i brendovi koji posluju na teritoriji BiH — među uobičajenim organizatorima su m:tel, Bingo, Konzum, HiFa Petrol i drugi. Deo igara je otvoren samo za građane BiH ili za kupce u određenim entitetima, pa je važno pročitati uslove pre prijave.',
      'Na ovoj strani izdvajamo igre koje su relevantne za BiH, bez onih namenjenih isključivo Srbiji, Hrvatskoj ili Crnoj Gori. Ispod aktivnih igara nalaze se i završene kampanje, kako bi imao uvid u ritam igara i mogao na vreme da se prijaviš za sledeću.',
    ],
    rules: [
      'Proveri da li igra važi za celu BiH ili samo za jedan entitet.',
      'Sačuvaj račun ili dokaz o kupovini ako ga pravila traže.',
      'Prijavi se preko zvaničnog sajta ili profila organizatora.',
    ],
    brands: ['m:tel', 'Bingo', 'Konzum', 'HiFa Petrol', 'LULU', 'Bočac Travel', 'BH Telecom', 'HT Eronet'],
    faqs: [
      {
        question: 'Da li su nagradne igre u BiH iste kao u Srbiji?',
        answer:
          'Nisu. Iako neki brendovi posluju u obe zemlje, pravila, nagrade i rokovi se često razlikuju po državi.',
      },
      {
        question: 'Mogu li da učestvujem ako nisam iz BiH?',
        answer:
          'Zavisi od pravila. Većina igara ograničava učešće na građane BiH ili kupce sa adresom u BiH.',
      },
      {
        question: 'Gde se objavljuju dobitnici?',
        answer:
          'Najčešće na sajtu organizatora ili na njegovim društvenim mrežama, u roku navedenom u pravilima.',
      },
    ],
  },
  'crna-gora': {
    slug: 'crna-gora',
    code: 'ME',
    name: 'Crna Gora',
    locative: 'Crnoj Gori',
    title: 'Nagradne igre Crna Gora — aktuelne i proverene',
    heading: 'Aktuelne nagradne igre u Crnoj Gori',
    description:
      'Aktuelne nagradne igre u Crnoj Gori: Voli, Idea CG, m:tel CG, One, Petrol i drugi. Proveri pravila i rokove pre učešća.',
    icon: '🇲🇪',
    intro: [
      'Nagradne igre u Crnoj Gori najčešće organizuju trgovinski lanci i brendovi kao što su Voli, Idea CG, m:tel CG, One, Petrol i Ina, ali i manji domaći biznisi. Igre se često vezuju za kupovinu u konkretnom lancu, račun ili učešće na društvenim mrežama, pa se pravila razlikuju od igre do igre.',
      'Ovde izdvajamo aktuelne igre dostupne građanima Crne Gore, a ispod njih i završene kampanje kako strana ne bi bila prazna kada je manje aktivnih igara. Pre učešća proveri da li igra važi za celu državu i da li su potrebni račun, kupovina ili prijava preko aplikacije.',
    ],
    rules: [
      'Proveri da li je igra ograničena na kupce određenog lanca.',
      'Sačuvaj račun ako je potreban za učešće.',
      'Prati zvanične kanale organizatora za rezultate.',
    ],
    brands: ['Voli', 'Idea CG', 'm:tel CG', 'One', 'Petrol', 'Ina', 'GameShop.me'],
    faqs: [
      {
        question: 'Koje nagradne igre su aktuelne u Crnoj Gori?',
        answer:
          'Na ovoj strani prikazujemo aktivne igre koje su dostupne građanima Crne Gore, sa rokom trajanja i kratkim opisom.',
      },
      {
        question: 'Da li mogu da učestvujem iz druge države?',
        answer:
          'Samo ako pravila igre to dozvoljavaju. Većina igara je ograničena na teritoriju Crne Gore.',
      },
      {
        question: 'Zašto vidim završene igre?',
        answer:
          'One služe kao pregled prethodnih kampanja i pomažu da lakše prepoznaš organizatore koji redovno prave nagradne igre.',
      },
    ],
  },
  hrvatska: {
    slug: 'hrvatska',
    code: 'HR',
    name: 'Hrvatska',
    locative: 'Hrvatskoj',
    title: 'Nagradne igre Hrvatska — aktuelne i proverene',
    heading: 'Aktuelne nagradne igre u Hrvatskoj',
    description:
      'Pregled nagradnih igara u Hrvatskoj: Konzum, Lidl, Plodine, Tommy, HT, A1 i drugi. Proveri uslove učešća i rokove.',
    icon: '🇭🇷',
    intro: [
      'Nagradne igre u Hrvatskoj organizuju trgovinski lanci, telekom operateri i brendovi kao što su Konzum, Lidl, Plodine, Tommy, HT i A1. Deo igara je otvoren samo za građane Hrvatske ili za kupce u pojedinim lancima, a uslovi učešća se razlikuju od kampanje do kampanje.',
      'Trenutno na ovoj strani ima manje aktivnih igara, pa ćemo je dopunjavati kako budu pristizale nove. U međuvremenu pogledaj završene igre ispod ili otvori sve nagradne igre na sajtu. Pre prijave uvek proveri pravila i da li igra važi za tvoju zemlju.',
      'Ako vodiš kampanju u Hrvatskoj i želiš da bude prikazana na ovoj strani, pošalji nam predlog preko stranice za predlaganje nagradnih igara.',
    ],
    rules: [
      'Proveri da li igra važi za Hrvatsku ili samo za drugu zemlju.',
      'Sačuvaj račun ako je uslov učešća kupovina.',
      'Prijavi se preko zvaničnog sajta ili profila brenda.',
    ],
    brands: ['Konzum', 'Lidl', 'Plodine', 'Tommy', 'HT', 'A1', 'Tele2'],
    faqs: [
      {
        question: 'Da li su hrvatske nagradne igre dostupne svima?',
        answer:
          'Ne. Većina je ograničena na građane Hrvatske ili kupce određenog lanca.',
      },
      {
        question: 'Zašto ima malo aktivnih igara?',
        answer:
          'Tržište je manje i kampanje se smenjuju. Stranu dopunjavamo novim igrama i prikazujemo završene kampanje.',
      },
      {
        question: 'Mogu li da učestvujem iz Srbije ili BiH?',
        answer:
          'Samo ako pravila igre izričito dozvoljavaju učešće izvan Hrvatske.',
      },
    ],
  },
};

/** Canonical public URL for a country hub. */
export const countryPath = (slug: string): string => `/drzava/${slug}`;

export const countryByCode = (code?: string | null): CountryHubConfig | undefined => {
  const key = (code || '').trim().toUpperCase();
  if (!key) return undefined;
  return Object.values(COUNTRY_HUBS).find(hub => hub.code === key);
};

/** Human-readable country name for a stored code (e.g. "RS" → "Srbija"). */
export const countryName = (code?: string | null): string => {
  return countryByCode(code)?.name || (code || '');
};
