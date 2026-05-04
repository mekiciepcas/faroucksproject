/**
 * Approximate country centroids (ISO 3166-1 alpha-2) for directory map pins.
 * Coordinates are not exact borders — privacy-safe aggregates only.
 */
export const COUNTRY_CENTROIDS: Record<string, { lat: number; lng: number }> = {
  CI: { lat: 7.54, lng: -5.55 },
  BF: { lat: 12.24, lng: -1.56 },
  SN: { lat: 14.5, lng: -14.45 },
  ML: { lat: 17.57, lng: -3.99 },
  TG: { lat: 8.62, lng: 0.82 },
  BJ: { lat: 9.31, lng: 2.32 },
  NE: { lat: 17.61, lng: 8.08 },
  CM: { lat: 7.37, lng: 12.35 },
  GA: { lat: -0.8, lng: 11.75 },
  CG: { lat: -0.23, lng: 15.83 },
  CD: { lat: -4.04, lng: 21.76 },
  GH: { lat: 7.95, lng: -1.02 },
  NG: { lat: 9.08, lng: 8.68 },
  MA: { lat: 31.79, lng: -7.09 },
  TN: { lat: 33.89, lng: 9.54 },
  DZ: { lat: 28.03, lng: 1.66 },
  EG: { lat: 26.82, lng: 30.8 },
  KE: { lat: -0.02, lng: 37.91 },
  RW: { lat: -1.94, lng: 29.87 },
  FR: { lat: 46.23, lng: 2.21 },
  BE: { lat: 50.5, lng: 4.47 },
  CH: { lat: 46.82, lng: 8.23 },
  DE: { lat: 51.17, lng: 10.45 },
  GB: { lat: 54.7, lng: -3.43 },
  CA: { lat: 56.13, lng: -106.35 },
  US: { lat: 39.83, lng: -98.58 },
};
