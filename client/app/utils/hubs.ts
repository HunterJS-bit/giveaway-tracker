export interface HubFaq {
  question: string;
  answer: string;
}

export interface HubConfig {
  slug: string;
  label: string;
  title: string;
  heading: string;
  description: string;
  icon: string;
  platform?: string;
  /** Public URL path for hubs that do not use /trgovinski-lanci/{slug}. */
  path?: string;
  /** Query sent to both the active and expired giveaway endpoints. */
  query?: Record<string, string | number>;
  eyebrow?: string;
  /** Unique paragraphs rendered above the feed. */
  intro?: string[];
  /** Short participation checklist rendered below the feed. */
  rules?: string[];
  faqs?: HubFaq[];
  brands?: string[];
  /** Hubs below this many active giveaways are not indexable. */
  minIndexableCount?: number;
  emptyTitle?: string;
  emptyText?: string;
  emptyLink?: string;
  emptyLinkLabel?: string;
}

export const PLATFORM_HUBS: Record<string, HubConfig> = {
  instagram: {
    slug: 'instagram',
    label: 'Instagram',
    title: 'Nagradne igre na Instagramu',
    heading: 'Nagradne igre na Instagramu',
    description: 'Aktuelne nagradne igre koje se igraju na Instagramu — prati, lajkuj, komentariši i osvoji nagradu.',
    icon: '📸',
    platform: 'Instagram',
  },
  facebook: {
    slug: 'facebook',
    label: 'Facebook',
    title: 'Nagradne igre na Facebooku',
    heading: 'Nagradne igre na Facebooku',
    description: 'Pregled aktuelnih nagradnih igara na Facebooku. Pronađi igru, učestvuj i osvoji vredne nagrade.',
    icon: '📘',
    platform: 'Facebook',
  },
  tiktok: {
    slug: 'tiktok',
    label: 'TikTok',
    title: 'Nagradne igre na TikToku',
    heading: 'Nagradne igre na TikToku',
    description: 'Najnovije nagradne igre na TikToku — prati nalog, snimi video i učestvuj u aktuelnim igrama.',
    icon: '🎵',
    platform: 'TikTok',
  },
  website: {
    slug: 'website',
    label: 'Sajtovi',
    title: 'Nagradne igre na sajtovima organizatora',
    heading: 'Nagradne igre na sajtovima',
    description: 'Nagradne igre koje se igraju direktno na sajtovima brendova i trgovinskih lanaca.',
    icon: '🌐',
    platform: 'Website',
  },
};

export const RETAILER_HUBS: Record<string, HubConfig> = {
  lidl: {
    slug: 'lidl',
    label: 'Lidl',
    title: 'Lidl nagradne igre — aktuelne akcije i pravila',
    heading: 'Lidl nagradne igre',
    description: 'Aktuelne Lidl nagradne igre i akcije. Pronađi igru, sačuvaj račun ako je potreban i učestvuj.',
    icon: '🛒',
    eyebrow: 'Trgovinski lanac · Lidl',
    intro: [
      'Lidl nagradne igre najčešće prate nedeljni katalog ili kupovinu određenih proizvoda. Na ovoj strani su okupljene samo aktivne Lidl kampanje, sa rokom prijave i jasno naznačenim uslovima učešća.',
      'Ako je za prijavu potreban fiskalni račun, sačuvaj ga dok se ne objave dobitnici. Završene Lidl akcije prikazujemo ispod aktivnih igara da vidiš kakve nagrade ovaj lanac najčešće poklanja.',
    ],
    rules: [
      'Proveri da li je uslov učešća kupovina konkretnog proizvoda ili bilo koja kupovina u Lidlu.',
      'Sačuvaj fiskalni račun i overi da li ga prijava traži u fotografisanom obliku.',
      'Prijavu šalji samo preko linka navedenog u pravilima kampanje.',
    ],
    faqs: [
      { question: 'Da li Lidl nagradne igre zahtevaju kupovinu?', answer: 'Zavisi od kampanje. Neke traže račun ili kupovinu određenog artikla, a druge imaju besplatno učešće preko sajta ili društvenih mreža.' },
      { question: 'Gde da prijavim Lidl nagradnu igru?', answer: 'Svaka igra ima svoj link za učešće. Otvori je iz liste i koristi dugme „Učestvuj odmah“ koje vodi do zvanične stranice organizatora.' },
    ],
    brands: ['Lidl', 'Dove Men+Care'],
    minIndexableCount: 2,
  },
  maxi: {
    slug: 'maxi',
    label: 'Maxi',
    title: 'Maxi nagradne igre — aktuelne kampanje i nagrade',
    heading: 'Maxi nagradne igre',
    description: 'Pregled aktuelnih Maxi nagradnih igara i akcija u Srbiji.',
    icon: '🛒',
    eyebrow: 'Trgovinski lanac · Maxi',
    intro: [
      'Maxi nagradne igre povezane su sa kupovinom u prodavnicama i promotivnim kampanjama brendova. Ova strana okuplja samo aktivne igre u kojima se kao mesto kupovine navodi Maxi.',
      'Pre slanja prijave proveri da li je potreban račun, do kada traje kampanja i da li se nagrada dodeljuje između svih prijava ili samo kupaca određenog proizvoda.',
    ],
    rules: [
      'Kupovinu obavi u periodu navedenom u pravilima igre.',
      'Fotografiši ceo račun ako je on dokaz o učešću — datum i broj računa moraju biti čitljivi.',
      'Prati objavu dobitnika na zvaničnom kanalu kampanje.',
    ],
    faqs: [
      { question: 'Kako da učestvujem u Maxi nagradnoj igri?', answer: 'Učestvuješ tako što ispuniš prijavu na linku organizatora i, kada je traženo, priložiš fiskalni račun iz Maxija.' },
      { question: 'Da li Maxi dodeljuje nagrade bez kupovine?', answer: 'Povremeno da. Filtriraj besplatne nagradne igre ili proveri uslove konkretne kampanje na ovoj strani.' },
    ],
    brands: ['Maxi', 'Pepsi', 'Dove Men+Care'],
    minIndexableCount: 2,
  },
  idea: {
    slug: 'idea',
    label: 'Idea',
    title: 'Idea nagradne igre — aktuelne akcije u Idea prodavnicama',
    heading: 'Idea nagradne igre',
    description: 'Aktuelne Idea nagradne igre i promotivne akcije. Učestvuj i osvoji vredne nagrade.',
    icon: '🛒',
    eyebrow: 'Trgovinski lanac · Idea',
    intro: [
      'Idea nagradne igre obično prate sezonske kampanje i kupovinu brendiranih proizvoda. Ovde su sve aktivne Idea igre na jednom mestu, bez mešanja sa isteklim akcijama.',
      'U prijavi se najčešće traži broj fiskalnog računa i potvrda da si kupio proizvod iz kampanje. Proveri pravila pre nego što pošalješ prijavu.',
    ],
    rules: [
      'Sačuvaj račun iz Idea prodavnice dok traje igra i dok se ne objave rezultati.',
      'Proveri da li se račun šalje kao fotografija ili samo unosi broj u formular.',
      'Jedna kupovina obično donosi jednu prijavu, osim ako pravila kažu drugačije.',
    ],
    faqs: [
      { question: 'Da li je račun iz Idea prodavnice obavezan?', answer: 'Većina kampanja ga traži kao dokaz kupovine, ali neke imaju besplatno učešće. Kod svake igre vidiš da li je potreban račun.' },
      { question: 'Gde su završene Idea nagradne igre?', answer: 'Ispod aktivne liste prikazujemo poslednje istekle kampanje, da možeš da vidiš dosadašnje nagrade i organizatore.' },
    ],
    brands: ['Idea', 'Frikom', 'Štark'],
    minIndexableCount: 2,
  },
  roda: {
    slug: 'roda',
    label: 'Roda',
    title: 'Roda nagradne igre — aktuelne kampanje za kupce',
    heading: 'Roda nagradne igre',
    description: 'Pregled aktuelnih Roda nagradnih igara i akcija za kupce.',
    icon: '🛒',
    eyebrow: 'Trgovinski lanac · Roda',
    intro: [
      'Roda nagradne igre najčešće su deo šoping akcija i kampanja proizvođača čija se roba prodaje u Roda marketima. Na ovoj strani su aktivne igre filtrirane baš po lancu Roda.',
      'Pre učešća proveri rok prijave i uslove: neke igre traže samo kupovinu, a druge i dodatni korak na sajtu organizatora.',
    ],
    rules: [
      'Kupi proizvod iz kampanje u Roda prodavnici u navedenom periodu.',
      'Sačuvaj fiskalni račun dok ne bude poznat dobitnik.',
      'Popuni prijavu na zvaničnom linku i prihvati pravila igre.',
    ],
    faqs: [
      { question: 'Da li svaka Roda akcija ima nagradnu igru?', answer: 'Ne. Na ovoj strani su samo kampanje koje imaju objavljena pravila i aktivan rok za prijavu.' },
      { question: 'Mogu li da učestvujem više puta?', answer: 'Broj prijava zavisi od pravila konkretne igre. Najčešće važi „jedan račun = jedna prijava“.' },
    ],
    brands: ['Roda', 'Frikom'],
    minIndexableCount: 2,
  },
  dm: {
    slug: 'dm',
    label: 'dm',
    title: 'dm nagradne igre — aktuelne akcije u drogerijama',
    heading: 'dm nagradne igre',
    description: 'Aktuelne dm nagradne igre i akcije u drogerijama dm.',
    icon: '🧴',
    eyebrow: 'Trgovinski lanac · dm',
    intro: [
      'dm nagradne igre okupljaju kampanje drogerije i brendova za negu i kućnu upotrebu. Ovde su samo aktivne dm igre, sa rokom prijave i potrebnim dokazom o kupovini.',
      'Završene kampanje prikazujemo ispod aktivnih — korisne su da vidiš koji brendovi se najčešće vraćaju i kakve nagrade nude.',
    ],
    rules: [
      'Proveri da li je proizvod iz kampanje kupljen u dm radnji ili online prodavnici.',
      'Sačuvaj račun ako je deo prijave, naročito kod kampanja sa više nagrada.',
      'Prijavu šalji na zvanični link kampanje, ne na komentare na društvenim mrežama.',
    ],
    faqs: [
      { question: 'Da li dm redovno objavljuje nagradne igre?', answer: 'Da, najčešće uz sezonske kampanje brendova za negu, lepotu i kućnu upotrebu. Nova igra se pojavi čim ima objavljena pravila.' },
      { question: 'Da li je učešće u dm igri besplatno?', answer: 'Zavisi od pravila. Neke kampanje traže dokaz o kupovini, dok se druge rešavaju kvizom ili prijavom bez kupovine.' },
    ],
    brands: ['dm', 'Dove Men+Care'],
    minIndexableCount: 2,
  },
  lilly: {
    slug: 'lilly',
    label: 'Lilly',
    title: 'Lilly nagradne igre — aktuelne akcije u apotekama',
    heading: 'Lilly nagradne igre',
    description: 'Pregled aktuelnih Lilly nagradnih igara i akcija u apotekama Lilly.',
    icon: '💊',
    eyebrow: 'Trgovinski lanac · Lilly',
    intro: [
      'Lilly nagradne igre vezane su za kupovinu u apotekama Lilly i promotivne kampanje brendova iz oblasti zdravlja i nege. Ova strana prikazuje samo aktivne igre za ovaj lanac.',
      'Kod kampanja u apotekama posebno je važno pročitati uslove uzrasta i način prijave, jer neke traže račun, a druge se rešavaju online kvizom.',
    ],
    rules: [
      'Proveri da li je kupljen proizvod iz kampanje i da li je račun obavezan.',
      'Prijavu šalji pre roka navedenog u pravilima igre.',
      'Čuvaj račun do objave dobitnika, jer se često traži za preuzimanje nagrade.',
    ],
    faqs: [
      { question: 'Da li Lilly igre traže kupovinu?', answer: 'Često da, ali ne uvek. Pogledaj uslove konkretne igre u listi — svaka kampanja jasno kaže da li je potreban račun.' },
      { question: 'Da li mogu da učestvujem ako nemam račun?', answer: 'Samo ako pravila igre ne traže dokaz o kupovini. U suprotnom je račun obavezan za validnu prijavu.' },
    ],
    brands: ['Lilly', 'Philips', 'Uniukiy'],
    minIndexableCount: 2,
  },
  voli: {
    slug: 'voli',
    label: 'Voli',
    title: 'Voli nagradne igre — aktuelne kampanje u Voli prodavnicama',
    heading: 'Voli nagradne igre',
    description: 'Aktuelne nagradne igre u kojima je mesto kupovine Voli. Proveri uslove, rok i način prijave.',
    icon: '🛒',
    eyebrow: 'Trgovinski lanac · Voli',
    intro: [
      'Voli nagradne igre najčešće nastaju u saradnji Volija i velikih brendova hrane i kućne potrošnje. Ovde su aktivne kampanje u kojima se kao prodavnica navodi Voli.',
      'Ako je uslov učešća kupovina, sačuvaj račun i proveri da li se u prijavi traži broj računa ili fotografija celog dokaza o kupovini.',
    ],
    rules: [
      'Kupi proizvod iz kampanje u Voli prodavnici u navedenom periodu.',
      'Sačuvaj fiskalni račun dok ne budu objavljeni dobitnici.',
      'Popuni prijavu na linku organizatora i prihvati pravila igre.',
    ],
    faqs: [
      { question: 'Da li Voli objavljuje sopstvene nagradne igre?', answer: 'Pored sopstvenih akcija, Voli se često pojavljuje kao mesto kupovine u kampanjama drugih brendova. Obe vrste su ovde.' },
      { question: 'Da li je račun obavezan za učešće?', answer: 'Kod većine kampanja jeste. Proveri uslove igre pre slanja prijave.' },
    ],
    brands: ['Voli', 'Nescafé', 'Pampers'],
    minIndexableCount: 2,
  },
};

/**
 * Retailer slugs that may arrive from the API but do not yet have hand-written
 * hub copy. They still get a real landing page, so every tag on a giveaway is
 * clickable and shows the inventory linked to that retailer.
 */
const RETAILER_LABELS: Record<string, string> = {
  crux: 'Crux',
  voli: 'Voli',
  'njamb-rs': 'Njamb',
  rondini: 'Rondini',
  'guarana-ba': 'Guarana',
  'mysim2go': 'Mysim2go',
  'bar-kod': 'Bar Kod',
  liberopizzans: 'Libero Pizza',
  'knowunity-rs': 'Knowunity',
  'gamashop-me': 'Gamashop.me',
  'apoteke-vida': 'Apoteke Vida',
  petrol: 'Petrol',
  'hifa-petrol': 'Hifa Petrol',
  konzum: 'Konzum',
  mercator: 'Mercator',
  mts: 'mts',
  a1: 'A1',
  yettel: 'Yettel',
  nis: 'NIS',
};

const RETAILER_ICONS: Record<string, string> = {
  rondini: '🍫',
  'guarana-ba': '🥤',
  'njamb-rs': '🍬',
  liberopizzans: '🍕',
  'knowunity-rs': '🎓',
  'gamashop-me': '🎮',
  'apoteke-vida': '💊',
  petrol: '⛽',
  'hifa-petrol': '⛽',
};

const prettifyRetailerSlug = (slug: string) => slug
  .split(/[-_]/)
  .filter(Boolean)
  .map(part => part.charAt(0).toUpperCase() + part.slice(1))
  .join(' ');

export const retailerPath = (slug?: string | null): string =>
  `/trgovinski-lanci/${encodeURIComponent((slug || '').trim().toLowerCase())}`;

/** Resolve a stored retailer slug to a hub config, including generated fallbacks. */
export const getRetailerHub = (slug?: string | null): HubConfig | undefined => {
  const key = (slug || '').trim().toLowerCase();
  if (!key) return undefined;
  if (RETAILER_HUBS[key]) return RETAILER_HUBS[key];

  const knownLabel = RETAILER_LABELS[key];
  if (!knownLabel) return undefined;

  const label = knownLabel || prettifyRetailerSlug(key);
  return {
    slug: key,
    label,
    title: `${label} nagradne igre — aktuelne kampanje`,
    heading: `${label} nagradne igre`,
    description: `Aktuelne nagradne igre povezane sa ${label}. Pronađi kampanje, rokove prijave i uslove učešća na jednom mestu.`,
    icon: RETAILER_ICONS[key] || '🏬',
    eyebrow: `Trgovinski lanac · ${label}`,
    query: { retailer: key },
    intro: [
      `Ovde su aktivne nagradne igre u kojima se kao prodavnica ili partner navodi ${label}. Kada organizator uz igru zabeleži ${label}, igra se pojavljuje i na ovoj strani.`,
      'Završene kampanje prikazujemo ispod aktivnih da vidiš dosadašnje nagrade i kako se igre najčešće rešavaju.',
    ],
    rules: [
      'Proveri da li je uslov učešća kupovina ili samo prijava na sajtu organizatora.',
      'Ako je potreban dokaz o kupovini, sačuvaj fiskalni račun do objave dobitnika.',
      'Prijavu šalji isključivo preko zvaničnog linka navedenog u pravilima igre.',
    ],
    faqs: [
      { question: `Da li su ${label} nagradne igre besplatne?`, answer: 'Zavisi od kampanje. Neke traže kupovinu ili račun, a druge imaju besplatno učešće preko sajta ili društvenih mreža.' },
      { question: `Gde prijaviti ${label} nagradnu igru?`, answer: 'Otvori konkretnu igru iz liste i koristi dugme „Učestvuj odmah“ koje vodi do stranice organizatora.' },
    ],
    brands: [label],
    minIndexableCount: 2,
  };
};

/** Entry-method hubs: two clean URLs for the two most searched filters. */
export const ENTRY_METHOD_HUBS: Record<string, HubConfig> = {
  'sa-fiskalnim-racunom': {
    slug: 'sa-fiskalnim-racunom',
    label: 'Sa fiskalnim računom',
    path: '/nagradne-igre-sa-fiskalnim-racunima',
    query: { receipts: 1 },
    eyebrow: 'Način učešća · Fiskalni račun',
    title: 'Nagradne igre sa fiskalnim računom — aktuelne i proverene',
    heading: 'Nagradne igre sa fiskalnim računom',
    description: 'Aktuelne nagradne igre u kojima je za učešće potreban fiskalni račun ili dokaz o kupovini. Proveri uslove pre prijave.',
    icon: '🧾',
    intro: [
      'Ovde su nagradne igre u kojima je fiskalni račun dokaz o učešću. Najčešće ga traže trgovinski lanci i brendovi koji nagrađuju kupce posle kupovine određenog proizvoda.',
      'Račun obično mora da bude sačuvan do objave dobitnika. Pre prijave proveri da li se traži broj računa, fotografija celog računa ili samo potvrda da si kupio proizvod iz kampanje.',
    ],
    rules: [
      'Sačuvaj original ili jasnu fotografiju računa — datum, broj računa i kupljeni proizvod moraju biti vidljivi.',
      'Kupovinu obavi isključivo u periodu koji pokriva pravila igre.',
      'Ne šalji tuđi račun i ne koristi više prijava ako pravila kažu „jedan račun = jedna prijava“.',
    ],
    faqs: [
      { question: 'Šta ako izgubim fiskalni račun?', answer: 'Bez računa prijava najčešće nije važeća. Neke prodavnice mogu da izdaju kopiju, ali to zavisi od njihove politike i pravila igre.' },
      { question: 'Da li svaka igra sa računom traži kupovinu?', answer: 'Da, račun je dokaz kupovine. Ako ne želiš da kupuješ, pogledaj besplatne nagradne igre bez kupovine.' },
    ],
    brands: ['Maxi', 'Idea', 'Lidl', 'Roda', 'dm', 'Voli'],
    minIndexableCount: 2,
    emptyTitle: 'Trenutno nema igara sa fiskalnim računima',
    emptyText: 'Kada organizatori objave novu igru koja zahteva fiskalni račun, pojaviće se ovde. U međuvremenu pogledaj besplatne nagradne igre.',
    emptyLink: '/besplatne-nagradne-igre',
    emptyLinkLabel: 'Besplatne nagradne igre',
  },
  'bez-kupovine': {
    slug: 'bez-kupovine',
    label: 'Bez kupovine',
    path: '/besplatne-nagradne-igre',
    query: { free: 1 },
    eyebrow: 'Način učešća · Bez kupovine',
    title: 'Besplatne nagradne igre bez kupovine — aktuelne',
    heading: 'Besplatne nagradne igre bez kupovine',
    description: 'Nagradne igre bez kupovine: učestvuj lajkom, komentarom, prijavom ili kvizom. Bez fiskalnog računa i bez trošenja novca.',
    icon: '🎁',
    intro: [
      'Besplatne nagradne igre bez kupovine rešavaju se lajkom, komentarom, tagovanjem prijatelja, kvizom ili prijavom na sajtu organizatora. Ovde su samo igre kod kojih učešće ne traži račun.',
      '„Besplatno“ se odnosi na učešće, ne na samu nagradu. I dalje obavezno pročitaj pravila: neke igre imaju uzrastne, geografske ili rokove prijave.',
    ],
    rules: [
      'Proveri da li je potreban samo lajk i komentar ili i dodatni korak, poput praćenja profila.',
      'Poštuj rok prijave — Instagram i Facebook kampanje često traju samo nekoliko dana.',
      'Ne koristi automate ili tuđe naloge; organizatori to najčešće diskvalifikuju.',
    ],
    faqs: [
      { question: 'Da li je učešće zaista besplatno?', answer: 'Da, ove igre ne traže kupovinu ni fiskalni račun. Mogu imati druge uslove, poput praćenja profila ili ostavljanja komentara.' },
      { question: 'Koje nagrade se najčešće poklanjaju?', answer: 'Tehnika, putovanja, ulaznice i proizvodi brendova. Primeri ispod aktivne liste prikazuju prošle kampanje.' },
    ],
    brands: ['Knowunity', 'Njamb', 'Trobojka wear', 'Gamashop.me'],
    minIndexableCount: 2,
    emptyTitle: 'Trenutno nema besplatnih nagradnih igara',
    emptyText: 'Nove besplatne nagradne igre objavljujemo redovno. Pogledaj sve aktivne igre ili se vrati malo kasnije.',
    emptyLink: '/nagradne-igre',
    emptyLinkLabel: 'Sve nagradne igre',
  },
};

/** Prize-type hubs reuse /kategorija/{slug}; no duplicate canonical URLs. */
export const PRIZE_HUBS: Record<string, HubConfig> = {
  putovanja: {
    slug: 'putovanja',
    label: 'Putovanja',
    path: '/kategorija/putovanja',
    query: { category: 'putovanja' },
    eyebrow: 'Vrsta nagrade · Putovanja',
    title: 'Putovanja — nagradne igre za odmor i putovanje snova',
    heading: 'Nagradne igre za putovanja',
    description: 'Aktuelne nagradne igre sa putovanjima kao nagradom — Maldivi, Evropa, gradski izleti i putovanja za dvoje.',
    icon: '✈️',
    intro: [
      'Nagradne igre sa putovanjem kao nagradom najčešće nude odmor za dve osobe, vikend u regionu ili letovanje u inostranstvu. Ovde su aktivne kampanje u kojima je putovanje glavna nagrada.',
      'Kod putovanja je ključno proveriti da li je nagrada za jednu ili dve osobe, ko snosi troškove prevoza i do kada mora da se rezerviše termin.',
    ],
    rules: [
      'Proveri da li je putovanje za jednu ili dve osobe i da li uključuje prevoz.',
      'Obrati pažnju na rok za rezervaciju i mogućnost zamene nagrade.',
      'Sačuvaj račun ako je kampanja vezana za kupovinu proizvoda.',
    ],
    faqs: [
      { question: 'Da li su putovanja u ovim igrama besplatna?', answer: 'Nagrada je putovanje, ali učešće može zahtevati kupovinu. Kod svake igre vidiš da li je potreban fiskalni račun.' },
      { question: 'Da li mogu da biram destinaciju?', answer: 'Zavisi od pravila. N kampanje nude fiksnu destinaciju, a druge dozvoljavaju izbor iz ponude organizatora.' },
    ],
    brands: ['Crux', 'Nescafé', 'Bočac Travel', 'Kantić Touristik'],
    minIndexableCount: 3,
  },
  automobili: {
    slug: 'automobili',
    label: 'Automobili',
    path: '/kategorija/automobili',
    query: { category: 'automobili' },
    eyebrow: 'Vrsta nagrade · Automobili',
    title: 'Automobili — nagradne igre sa automobilom kao nagradom',
    heading: 'Nagradne igre sa automobilima',
    description: 'Aktuelne nagradne igre u kojima se poklanja automobil — BYD, Porsche i drugi modeli, uz jasne uslove učešća.',
    icon: '🚗',
    intro: [
      'Nagradne igre sa automobilom spadaju među najtraženije kampanje. Ovde su aktuelne igre u kojima je automobil glavna nagrada, uz rok prijave i potrebne uslove.',
      'Pre učešća proveri da li se automobil poklanja u punom vlasništvu ili kao najam, ko plaća porez i registraciju i da li postoji mogućnost zamene za novčanu vrednost.',
    ],
    rules: [
      'Proveri da li je uslov učešća kupovina, plaćanje računa ili besplatna prijava.',
      'Sačuvaj dokaz o učešću do objave dobitnika.',
      'Pročitaj sitna slova o preuzimanju vozila i troškovima oko registracije.',
    ],
    faqs: [
      { question: 'Da li je automobil uvek glavna nagrada?', answer: 'Na ovoj strani jeste. Filtrirane su samo kampanje u kojima je automobil naveden kao nagrada.' },
      { question: 'Mogu li da učestvujem bez kupovine?', answer: 'Ponekad. Kod svake igre vidiš da li se traži fiskalni račun ili je prijava besplatna.' },
    ],
    brands: ['Yettel Bank', 'Hifa Petrol', 'Eko pumpe', 'm:tel'],
    minIndexableCount: 2,
  },
  tehnologija: {
    slug: 'tehnologija',
    label: 'Tehnika',
    path: '/kategorija/tehnologija',
    query: { category: 'tehnologija' },
    eyebrow: 'Vrsta nagrade · Tehnika',
    title: 'Tehnika i elektronika — nagradne igre sa tehnološkim nagradama',
    heading: 'Nagradne igre — tehnika i elektronika',
    description: 'Aktuelne nagradne igre sa tehnikom kao nagradom — telefoni, AirPods, računari, gaming oprema i kućni uređaji.',
    icon: '💻',
    intro: [
      'Nagradne igre sa tehnikom nude telefone, slušalice, računare, konzole i kućne uređaje. Ovde su aktivne kampanje čija je nagrada konkretan tehnološki proizvod.',
      'Pre prijave proveri tačan model nagrade, da li se dodeljuje više nagrada i da li je uz učešće vezana kupovina određenog proizvoda.',
    ],
    rules: [
      'Proveri tačan model i broj dostupnih nagrada u pravilima kampanje.',
      'Ako je uslov kupovina, sačuvaj fiskalni račun do objave dobitnika.',
      'Kod Instagram kampanja prati sve korake — lajk, komentar i praćenje profila.',
    ],
    faqs: [
      { question: 'Gde naći nagradne igre za AirPods ili telefon?', answer: 'Na ovoj strani su aktivne kampanje sa tehnikom. Koristi pretragu sajta za konkretan model ako je tražiš.' },
      { question: 'Da li su sve tehnološke igre besplatne?', answer: 'Nisu. Neke traže kupovinu ili račun, a druge se rešavaju lajkom i komentarom. Uslovi su navedeni kod svake igre.' },
    ],
    brands: ['Knowunity', 'Gamashop.me', 'Rondini', 'Philips'],
    minIndexableCount: 3,
  },
};
