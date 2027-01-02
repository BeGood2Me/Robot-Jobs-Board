import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { loadEnvConfig } from '@next/env';
import type { NextConfig } from 'next';

function monorepoRoot() {
  let dir = process.cwd();
  for (let i = 0; i < 6; i++) {
    if (existsSync(resolve(dir, 'pnpm-workspace.yaml'))) return dir;
    const parent = dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  return resolve(process.cwd(), '../..');
}

loadEnvConfig(monorepoRoot());

const nextConfig: NextConfig = {
  agentRules: false,
  env: {
    // Bake in so SSG never falls back to Neon when free-tier transfer is exhausted.
    SNAPSHOT_ONLY: process.env.SNAPSHOT_ONLY ?? '1',
  },
  transpilePackages: [
    '@robot-jobs-board/db',
    '@robot-jobs-board/config',
    '@robot-jobs-board/ingestion',
    '@robot-jobs-board/taxonomy',
    '@robot-jobs-board/snapshot',
    '@robot-jobs-board/mcp',
    '@robot-jobs-board/intel',
    '@robot-jobs-board/board-tools',
  ],
  // Keep ~2.5k per-job gzip bodies out of serverless traces (served as static CDN files).
  outputFileTracingExcludes: {
    '*': ['./public/snapshot/jobs/**/*'],
  },
  outputFileTracingIncludes: {
    '/api/mcp': ['../../data/visa/**/*'],
    '/api/mcp/route': ['../../data/visa/**/*'],
  },
  serverExternalPackages: ['@prisma/client', 'prisma', 'stripe'],
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'boards.greenhouse.io' },
      { protocol: 'https', hostname: 'job-boards.greenhouse.io' },
    ],
  },
  async headers() {
    return [
      {
        source: '/embed/jobs',
        headers: [
          {
            key: 'Content-Security-Policy',
            value: 'frame-ancestors *',
          },
          {
            key: 'X-Robots-Tag',
            value: 'noindex, nofollow',
          },
        ],
      },
      {
        source: '/embed/jobs/:path*',
        headers: [
          {
            key: 'Content-Security-Policy',
            value: 'frame-ancestors *',
          },
          {
            key: 'X-Robots-Tag',
            value: 'noindex, nofollow',
          },
        ],
      },
      {
        source: '/tools/embed/jobs',
        headers: [
          {
            key: 'Content-Security-Policy',
            value: 'frame-ancestors *',
          },
          {
            key: 'X-Robots-Tag',
            value: 'noindex, nofollow',
          },
        ],
      },
      {
        source: '/tools/embed/jobs/:path*',
        headers: [
          {
            key: 'Content-Security-Policy',
            value: 'frame-ancestors *',
          },
          {
            key: 'X-Robots-Tag',
            value: 'noindex, nofollow',
          },
        ],
      },
      {
        source: '/rjb-embed.js',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=86400, stale-while-revalidate=604800',
          },
        ],
      },
    ];
  },
  async redirects() {
    return [
      {
        source: '/:path*',
        has: [{ type: 'host', value: 'robotjobsboard.com' }],
        destination: 'https://www.robotjobsboard.com/:path*',
        permanent: true,
      },
      // CDN redirect — avoids a force-dynamic Node function for legacy /jobs URLs.
      { source: '/jobs', destination: '/', permanent: true },
      { source: '/blog', destination: '/guides', permanent: true },
      { source: '/blog/:slug', destination: '/guides/:slug', permanent: true },
      { source: '/skills/:slug-jobs', destination: '/?tag=:slug', permanent: true },
      { source: '/embed', destination: '/tools/embed', permanent: true },
      { source: '/embed/jobs', destination: '/tools/embed/jobs', permanent: true },
      { source: '/tools/glossary', destination: '/tools', permanent: true },
      { source: '/tools/glossary/:termSlug', destination: '/tools', permanent: true },
    ];
  },
  async rewrites() {
    return [
      // One-segment /jobs/{slug} → by-slug handler (cannot use /jobs/[slug] beside /jobs/[id]/[slug]).
      { source: '/jobs/:slug', destination: '/jobs/by-slug/:slug' },
      // Public RSS — served via snapshot-only /rss/* handlers.
      { source: '/robotics-jobs.rss', destination: '/rss/all' },
      { source: '/robots/:slug.rss', destination: '/rss/robots/:slug' },
      { source: '/locations/:slug.rss', destination: '/rss/locations/:slug' },
      { source: '/companies/:slug.rss', destination: '/rss/companies/:slug' },
    ];
  },
};

export default nextConfig;
