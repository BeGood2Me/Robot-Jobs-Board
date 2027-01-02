'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const tabs = [
  { href: '/tools', label: 'All tools', exact: true },
  { href: '/tools/visa-sponsors', label: 'Visa sponsors', exact: false },
  { href: '/tools/visa-sponsors/hiring', label: 'Sponsors hiring', exact: false },
  { href: '/tools/embed', label: 'Embed', exact: false },
];

export function ToolsSubNav() {
  const pathname = usePathname();
  return (
    <nav className="flex flex-wrap gap-2 border-b border-line pb-4" aria-label="Tools sections">
      {tabs.map((tab) => {
        const active = tab.exact
          ? pathname === tab.href
          : pathname === tab.href || pathname.startsWith(`${tab.href}/`);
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