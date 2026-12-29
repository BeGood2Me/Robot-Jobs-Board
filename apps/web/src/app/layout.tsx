import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { Geist, Geist_Mono } from 'next/font/google';
import { GoogleAnalytics } from '@next/third-parties/google';
import { Analytics } from '@vercel/analytics/next';
import { SpeedInsights } from '@vercel/speed-insights/next';
import { JobPathViewTracker } from '@/components/job-path-view-tracker';
import { SiteFooter } from '@/components/site-footer';
import { SiteNav } from '@/components/site-nav';
import { getSiteUrl } from '@/lib/site';
import './globals.css';

const gaId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID ?? 'G-6H8HLRSJ6J';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

export const metadata: Metadata = {
  title: {
    default: 'Robot Jobs Board',
    template: '%s – Robot Jobs Board',
  },
  description:
    'Robotics jobs board for engineers, technicians, and operators — United States, United Kingdom, Canada, and remote roles updated from company ATS boards.',
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000'),
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: 'any' },
      { url: '/icon.png', type: 'image/png', sizes: '48x48' },
      { url: '/icon-192.png', type: 'image/png', sizes: '192x192' },
    ],
    apple: [{ url: '/apple-icon.png', sizes: '180x180', type: 'image/png' }],
    shortcut: '/favicon.ico',
  },
};

export default async function RootLayout({ children }: LayoutProps<'/'>) {
  const hdrs = await headers();
  const embedChrome = hdrs.get('x-embed-chrome') === '1';

  const siteUrl = getSiteUrl();

  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} ${embedChrome ? '' : 'dark'} h-full`}
    >
      <head>
        <link
          rel="alternate"
          type="text/plain"
          href={`${siteUrl.replace(/\/$/, '')}/llms.txt`}
          title="Robot Jobs Board — summary for AI and LLM crawlers"
        />
      </head>
      <body
        className={
          embedChrome
            ? 'bg-transparent font-sans text-foreground antialiased'
            : 'flex min-h-full flex-col overflow-x-clip bg-background font-sans text-foreground antialiased'
        }
      >
        {!embedChrome ? (
          <a
            href="#content"
            className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-50 focus:rounded-lg focus:bg-foreground focus:px-3 focus:py-2 focus:text-background"
          >
            Skip to content
          </a>
        ) : null}
        {!embedChrome ? <SiteNav /> : null}
        <main id="content" className={embedChrome ? 'min-h-0' : 'relative z-0 flex-1'}>
          {children}
        </main>
        {!embedChrome ? <SiteFooter /> : null}
        {!embedChrome ? <JobPathViewTracker /> : null}
        {!embedChrome ? <Analytics /> : null}
        {!embedChrome ? <SpeedInsights /> : null}
        {!embedChrome ? <GoogleAnalytics gaId={gaId} /> : null}
      </body>
    </html>
  );
}
