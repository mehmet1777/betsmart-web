/**
 * BetSmart - Ortak Sabitler
 */

// Majör ligler listesi
export const MAJOR_LEAGUES = [
  'Türkiye Süper Lig', 'Türkiye 1. Lig',
  'Almanya Bundesliga', 'Almanya 2. Bundesliga',
  'İspanya LaLiga', 'İspanya LaLiga 2',
  'İtalya Serie A', 'İtalya Serie B',
  'İngiltere Premier Lig', 'İngiltere Championship',
  'Belçika Pro Lig', 'Belçika 1. Lig B',
  'Portekiz Premier Lig', 'Portekiz 2. Lig',
  'Brezilya Serie A', 'Brezilya Serie B',
  'Fransa Ligue 1', 'Fransa Ligue 2',
  'Hollanda Eredivisie', 'Hollanda Eerste Divisie',
  'Norveç Eliteserien', 'Norveç 1. Lig',
  'Meksika Liga MX', 'Meksika Liga de Expansión MX',
  'Arjantin Premier Lig',
  'Rusya Premier Lig'
];

/**
 * Bir ligin majör lig olup olmadığını kontrol eder
 */
export const isMajorLeague = (league: string): boolean => {
  return MAJOR_LEAGUES.includes(league);
};
