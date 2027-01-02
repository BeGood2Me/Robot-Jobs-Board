'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const tabs = [
  { href: '/intelligence', label: 'Overview', exact: true },
  { href: '/intelligence/pay', label: 'Pay', exact: false },
  { href: '/intelligence/skills', label: 'Skills', exact: false },
  { href: '/intelligence/locations', label: 'Locations', exact: false },
  { href: '/intelligence/companies', label: 'Employers', exact: false },
];

export function IntelSubNav() {
  const pathname = usePathname();
  return (
    <nav className="flex flex-wrap gap-2 border-b border-line pb-4" aria-label="Intelligence sections">
      {tabs.map((tab) => {
        const active = tab.exact ? pathname === tab.href : pathname === tab.href || pathname.startsWith(`${tab.href}/`);
        return (
          <Link
            key={tab.href}
            href={tab.href}
            className={`rounded-full px-3 py-1 text-sm font-semibold transition-colors ${
              active ? 'bg-chip text-foreground' : 'text-muted hover:text-foreground'
            }`}
          >
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}