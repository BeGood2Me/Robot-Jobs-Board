import Link from 'next/link';
import { NewsletterSignup } from '@/components/newsletter-signup';

const exploreLinks = [
  { href: '/', label: 'Jobs' },
  { href: '/companies', label: 'Companies' },
  { href: '/categories', label: 'Categories' },
  { href: '/intelligence', label: 'Intel' },
  { href: '/tools', label: 'Tools' },
  { href: '/guides', label: 'Guides' },
  { href: '/rss', label: 'RSS' },
  { href: '/post-a-job', label: 'Post a job' },
] as const;

const hubLinks = [
  { href: '/robots/humanoid-jobs', label: 'Humanoid jobs' },
  { href: '/robots/amr-jobs', label: 'AMR jobs' },
  { href: '/robots/drone-jobs', label: 'Drone jobs' },
  { href: '/locations/united-states-robotics-jobs', label: 'US jobs' },
  { href: '/locations/united-kingdom-robotics-jobs', label: 'UK jobs' },
  { href: '/locations/canada-robotics-jobs', label: 'Canada jobs' },
  { href: '/locations/remote-robotics-jobs', label: 'Remote jobs' },
] as const;

function FooterColumn({ title, links }: { title: string; links: readonly { href: string; label: string }[] }) {
  return (
    <nav className="min-w-[9rem]">
      <h2 className="text-xs font-semibold uppercase tracking-wide text-foreground">{title}</h2>
      <ul className="mt-3 space-y-2 text-sm text-muted">
        {links.map((link) => (
          <li key={link.href}>
            <Link href={link.href} className="hover:text-foreground">
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export function SiteFooter() {
  return (
    <footer className="relative z-10 mt-16 shrink-0 border-t border-line bg-background px-6 py-16 pb-[max(4rem,env(safe-area-inset-bottom))]">
      <div className="mx-auto max-w-6xl">
        <NewsletterSignup source="footer" variant="footer" />
      </div>
      <div className="mx-auto mt-10 grid max-w-6xl gap-10 lg:grid-cols-[1.2fr_1fr_1fr_1fr]">
        <div>
          <p className="text-sm font-semibold text-foreground">Robot Jobs Board</p>
          <p className="mt-3 max-w-sm text-sm text-muted">
            Robotics jobs from company ATS feeds, plus guides, hiring intelligence, and free tools for candidates.
          </p>
          <p className="mt-4 text-sm text-muted">
            <Link href="/llms.txt" className="hover:text-foreground">
              llms.txt
            </Link>{' '}
            for agents and citations
          </p>
        </div>
        <FooterColumn title="Explore" links={exploreLinks} />
        <FooterColumn title="Job hubs" links={hubLinks} />
        <nav className="min-w-[9rem]">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-foreground">Legal</h2>
          <ul className="mt-3 space-y-2 text-sm text-muted">
            <li>
              <Link href="/privacy" className="hover:text-foreground">
                Privacy
              </Link>
            </li>
            <li>
              <Link href="/terms" className="hover:text-foreground">
                Terms
              </Link>
            </li>
          </ul>
        </nav>
      </div>
    </footer>
  );
}