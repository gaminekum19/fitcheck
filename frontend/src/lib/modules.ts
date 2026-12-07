/** Build plan. Pages that are not built yet read from here so they say so honestly. */
export const MODULES = {
  auth: { n: 2, name: 'Accounts & database' },
  analysis: { n: 3, name: 'Photo upload & AI analysis' },
  style: { n: 4, name: 'Fashion profile & style selection' },
  looks: { n: 5, name: 'Outfit recommendation engine' },
  catalogue: { n: 6, name: 'Product catalogue & price comparison' },
  admin: { n: 7, name: 'Admin catalogue panel' },
  profile: { n: 8, name: 'Saved looks, history & data controls' },
} as const
