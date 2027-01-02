import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { VisaCompanyRecord } from '@robot-jobs-board/board-tools';
import { z } from 'zod';
import { getSiteUrl } from './api';
import { errorResult, jsonResult } from './format';
import {
  IntelSection,
  intelSectionPayload,
  loadIntelDashboard,
  pageUrl,
  readVisaBundle,
  ROLE_FAMILIES_DOC,
  sponsorsHiringSummary,
} from './visa-intel';

export function registerVisaIntelTools(server: McpServer) {
  server.registerTool(
    'list_visa_sponsors',
    {
      title: 'List H-1B matched robotics employers',
      description:
        'Board employers matched to U.S. DOL H-1B disclosure data. For wages and filing detail use get_visa_sponsor. Human-readable pages at /tools/visa-sponsors.',
      inputSchema: {
        q: z.string().optional().describe('Filter by company name'),
        limit: z.number().int().min(1).max(100).optional(),
      },
    },
    async ({ q, limit }) => {
      try {
        const bundle = readVisaBundle();
        const needle = q?.trim().toLowerCase();
        let rows = bundle.companies.filter(
          (c: VisaCompanyRecord) => c.dolMatched && (c.latestFy?.h1bCertified ?? 0) > 0,
        );
        if (needle) {
          rows = rows.filter(
            (c: VisaCompanyRecord) =>
              c.companyName.toLowerCase().includes(needle) || c.companySlug.toLowerCase().includes(needle),
          );
        }
        rows.sort(
          (a: VisaCompanyRecord, b: VisaCompanyRecord) =>
            (b.latestFy?.h1bCertified ?? 0) - (a.latestFy?.h1bCertified ?? 0),
        );
        const take = limit ?? 40;
        return jsonResult({
          generatedAt: bundle.generatedAt,
          latestFiscalYear: bundle.latestFiscalYear,
          total: rows.length,
          pageUrl: pageUrl('/tools/visa-sponsors'),
          sponsors: rows.slice(0, take).map((c: VisaCompanyRecord) => ({
            companySlug: c.companySlug,
            companyName: c.companyName,
            h1bLatest: c.latestFy?.h1bCertified ?? 0,
            medianOfferedBase: c.latestFy?.wageMedian ?? null,
            pageUrl: pageUrl(`/tools/visa-sponsors/${c.companySlug}`),
          })),
        });
      } catch (error) {
        return errorResult(error);
      }
    },
  );

  server.registerTool(
    'get_visa_sponsor',
    {
      title: 'Get visa sponsor profile',
      description: 'DOL match, fiscal-year H-1B counts, top titles, and wage medians for one board employer.',
      inputSchema: {
        company_slug: z.string().min(1).describe('Company slug from list_visa_sponsors or list_companies'),
      },
    },
    async ({ company_slug }) => {
      try {
        const bundle = readVisaBundle();
        const rec = bundle.companies.find((c: VisaCompanyRecord) => c.companySlug === company_slug);
        if (!rec) return errorResult(new Error(`No visa record for company_slug=${company_slug}`));
        return jsonResult({
          generatedAt: bundle.generatedAt,
          latestFiscalYear: bundle.latestFiscalYear,
          company: rec,
          pageUrl: pageUrl(`/tools/visa-sponsors/${company_slug}`),
        });
      } catch (error) {
        return errorResult(error);
      }
    },
  );

  server.registerTool(
    'list_sponsors_hiring',
    {
      title: 'H-1B sponsors hiring robotics roles',
      description:
        'Matched sponsors with open roles in the last 7 days, by role family. Omit role_family_slug for the hub summary.',
      inputSchema: {
        role_family_slug: z
          .string()
          .optional()
          .describe(
            `Role family slug, e.g. ${ROLE_FAMILIES_DOC.slice(0, 3)
              .map((f: { slug: string }) => f.slug)
              .join(', ')}`,
          ),
      },
    },
    async ({ role_family_slug }) => {
      try {
        const data = await sponsorsHiringSummary(role_family_slug);
        if (!data) {
          return errorResult(new Error(`Unknown role_family_slug=${role_family_slug}`));
        }
        return jsonResult({ roleFamilies: ROLE_FAMILIES_DOC, ...data });
      } catch (error) {
        return errorResult(error);
      }
    },
  );

  server.registerTool(
    'get_hiring_intelligence',
    {
      title: 'Hiring intelligence from the daily snapshot',
      description:
        'Aggregated pay, skills, locations, and employers from active listings (not individual job postings).',
      inputSchema: {
        section: z
          .enum(['overview', 'pay', 'skills', 'locations', 'companies'])
          .describe('Intel hub section'),
        slug: z
          .string()
          .optional()
          .describe('Detail slug: company_slug, skill slug, location slug, or pay role id from /intelligence/pay'),
      },
    },
    async ({ section, slug }) => {
      try {
        const data = await loadIntelDashboard();
        const payload = intelSectionPayload(data, section as IntelSection, slug);
        if (!payload) {
          return errorResult(new Error(`No intel for section=${section} slug=${slug ?? ''}`));
        }
        return jsonResult(payload);
      } catch (error) {
        return errorResult(error);
      }
    },
  );

  server.registerTool(
    'get_embed_widget_info',
    {
      title: 'Embeddable jobs widget',
      description:
        'Returns canonical iframe/script docs URLs and example feed parameters. Widget iframes under /tools/embed/jobs are noindex.',
      inputSchema: {
        feed: z.enum(['all', 'humanoid', 'amr', 'drone', 'remote']).optional(),
        limit: z.number().int().min(3).max(25).optional(),
      },
    },
    async ({ feed, limit }) => {
      const f = feed ?? 'all';
      const n = limit ?? 8;
      const params = new URLSearchParams({ feed: f, limit: String(n), utm_campaign: 'mcp' });
      const site = getSiteUrl().replace(/\/$/, '');
      return jsonResult({
        docsUrl: `${site}/tools/embed`,
        iframeUrl: `${site}/tools/embed/jobs?${params.toString()}`,
        scriptUrl: `${site}/rjb-embed.js`,
        feeds: ['all', 'humanoid', 'amr', 'drone', 'remote'],
      });
    },
  );

  server.registerResource(
    'llms-txt',
    `${getSiteUrl()}/llms.txt`,
    {
      title: 'llms.txt site summary',
      description: 'Crawler-oriented index of jobs, tools, intelligence, MCP, and guides.',
      mimeType: 'text/plain',
    },
    async (uri) => {
      const res = await fetch(uri.href, {
        headers: { Accept: 'text/plain', 'User-Agent': 'robot-jobs-board-mcp/0.2' },
      });
      const text = res.ok ? await res.text() : 'Failed to load llms.txt';
      return {
        contents: [{ uri: uri.href, mimeType: 'text/plain', text }],
      };
    },
  );
}