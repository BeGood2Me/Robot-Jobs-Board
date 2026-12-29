import { unstable_cache } from 'next/cache';

type AshbyBoardJob = {
  id: string;
  address?: {
    postalAddress?: {
      postalCode?: string | null;
    } | null;
  } | null;
};

async function fetchAshbyPostalCode(board: string, externalId: string): Promise<string | null> {
  const url = `https://api.ashbyhq.com/posting-api/job-board/${encodeURIComponent(board)}?includeCompensation=true`;
  const response = await fetch(url, {
    headers: { Accept: 'application/json' },
    next: { revalidate: 86_400 },
  });
  if (!response.ok) return null;
  const data = (await response.json()) as { jobs?: AshbyBoardJob[]; jobPostings?: AshbyBoardJob[] };
  const jobs = data.jobs ?? data.jobPostings ?? [];
  const match = jobs.find((job) => String(job.id) === externalId);
  const postal = match?.address?.postalAddress?.postalCode?.trim();
  return postal || null;
}

const cachedAshbyPostal = unstable_cache(
  async (board: string, externalId: string) => fetchAshbyPostalCode(board, externalId),
  ['ashby-job-postal'],
  { revalidate: 86_400 },
);

/** Public Ashby board often has postalCode even when our snapshot locationRaw does not. */
export async function ashbyPostalCodeForJob(input: {
  sourceSystem: string;
  externalId: string;
  companySourceIdentifier: string | null;
}): Promise<string | null> {
  if (input.sourceSystem !== 'ashby') return null;
  const board = input.companySourceIdentifier?.trim();
  if (!board) return null;
  return cachedAshbyPostal(board, input.externalId);
}