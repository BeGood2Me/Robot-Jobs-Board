export type HomeEmployerPromo = {
  href: string;
  title: string;
  description: string;
  cta: string;
  placement: string;
};

/** Homepage hero (lg+) and mobile footer — in-house employer promo. Third-party slots later. */
function homeEmployerPromoEnabled(): boolean {
  const raw = process.env.NEXT_PUBLIC_HOME_EMPLOYER_PROMO?.trim().toLowerCase();
  if (raw === '0' || raw === 'false' || raw === 'no') return false;
  return true;
}

export function getHomeEmployerPromo(): HomeEmployerPromo | null {
  if (!homeEmployerPromoEnabled()) return null;

  return {
    href: '/post-a-job',
    placement: 'home-post-a-job',
    title: 'Hiring for robotics?',
    description:
      'Pin your role near the top of the board — from $149 (30, 60, or 90 days). Candidates apply on your career page.',
    cta: 'Post a Featured job',
  };
}