import { buildLlmsTxtBody } from '@/lib/llms-txt';
import { PUBLIC_REVALIDATE_SECONDS } from '@/lib/site';

export async function GET() {
  const body = await buildLlmsTxtBody();
  return new Response(body, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': `public, s-maxage=${PUBLIC_REVALIDATE_SECONDS}, stale-while-revalidate=86400`,
    },
  });
}