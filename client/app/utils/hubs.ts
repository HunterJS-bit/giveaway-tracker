export interface HubConfig {
  slug: string;
  label: string;
  title: string;
  heading: string;
  description: string;
  icon: string;
  platform?: string;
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
    title: 'Lidl nagradne igre',
    heading: 'Lidl nagradne igre',
    description: 'Aktuelne Lidl nagradne igre i akcije. Pronađi igru, sačuvaj račun ako je potreban i učestvuj.',
    icon: '🛒',
  },
  maxi: {
    slug: 'maxi',
    label: 'Maxi',
    title: 'Maxi nagradne igre',
    heading: 'Maxi nagradne igre',
    description: 'Pregled aktuelnih Maxi nagradnih igara i akcija u Srbiji.',
    icon: '🛒',
  },
  idea: {
    slug: 'idea',
    label: 'Idea',
    title: 'Idea nagradne igre',
    heading: 'Idea nagradne igre',
    description: 'Aktuelne Idea nagradne igre i promotivne akcije. Učestvuj i osvoji vredne nagrade.',
    icon: '🛒',
  },
  roda: {
    slug: 'roda',
    label: 'Roda',
    title: 'Roda nagradne igre',
    heading: 'Roda nagradne igre',
    description: 'Pregled aktuelnih Roda nagradnih igara i akcija za kupce.',
    icon: '🛒',
  },
  dm: {
    slug: 'dm',
    label: 'dm',
    title: 'dm nagradne igre',
    heading: 'dm nagradne igre',
    description: 'Aktuelne dm nagradne igre i akcije u drogerijama dm.',
    icon: '🧴',
  },
  lilly: {
    slug: 'lilly',
    label: 'Lilly',
    title: 'Lilly nagradne igre',
    heading: 'Lilly nagradne igre',
    description: 'Pregled aktuelnih Lilly nagradnih igara i akcija u apotekama Lilly.',
    icon: '💊',
  },
};
