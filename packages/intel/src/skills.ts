export function skillSlug(label: string, tagSlug?: string): string {
  if (tagSlug?.trim()) return tagSlug.trim();
  return (
    label
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'skill'
  );
}

export function jobHasSkillSlug(job: { skills: string[]; skillSlugs: string[] }, slug: string): boolean {
  if (job.skillSlugs.includes(slug)) return true;
  return job.skills.some((s) => skillSlug(s) === slug);
}