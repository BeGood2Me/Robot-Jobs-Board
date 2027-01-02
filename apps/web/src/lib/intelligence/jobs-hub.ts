import staticParams from '@/lib/snapshot/static-params.json';

const COUNTRY_JOB_HUBS = new Set(
  staticParams.places
    .map((row) => row.place?.trim())
    .filter((place): place is string => Boolean(place)),
);

/** Live jobs hub for a country slug (e.g. `germany` → `/locations/germany-robotics-jobs`), or null if not prebuilt. */
export function countryJobsHubHref(countrySlug: string): string | null {
  const place = `${countrySlug}-robotics-jobs`;
  return COUNTRY_JOB_HUBS.has(place) ? `/locations/${place}` : null;
}