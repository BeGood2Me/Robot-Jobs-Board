declare module 'zipcodes' {
  export type ZipRecord = { zip: string; city: string; state: string };

  export function lookupByName(city: string, state: string): ZipRecord[];
}