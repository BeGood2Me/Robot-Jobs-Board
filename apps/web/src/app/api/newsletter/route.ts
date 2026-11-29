import { NextResponse } from 'next/server';
import { apiRateLimitResponse } from '@/lib/api-rate-limit';

const KIT_API = 'https://api.kit.com/v4';

function kitHeaders(apiKey: string): HeadersInit {
  return {
    'Content-Type': 'application/json',
    Accept: 'application/json',
    'X-Kit-Api-Key': apiKey,
  };
}

function kitErrorMessage(data: unknown, fallback: string): string {
  if (data && typeof data === 'object' && 'errors' in data) {
    const errors = (data as { errors?: unknown }).errors;
    if (Array.isArray(errors) && typeof errors[0] === 'string') return errors[0];
  }
  return fallback;
}

async function upsertKitSubscriber(
  apiKey: string,
  email: string,
  source: string,
): Promise<{ ok: true } | { ok: false; status: number; detail: string }> {
  const response = await fetch(`${KIT_API}/subscribers`, {
    method: 'POST',
    headers: kitHeaders(apiKey),
    body: JSON.stringify({
      email_address: email,
      state: 'active',
      fields: { source },
    }),
  });

  if (response.ok || response.status === 200 || response.status === 201 || response.status === 202) {
    return { ok: true };
  }

  let data: unknown;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  return {
    ok: false,
    status: response.status,
    detail: kitErrorMessage(data, 'Could not subscribe. Try again.'),
  };
}

async function addKitFormSubscriber(
  apiKey: string,
  formId: string,
  email: string,
  referrer: string | undefined,
): Promise<{ ok: true } | { ok: false; status: number; detail: string }> {
  const response = await fetch(`${KIT_API}/forms/${formId}/subscribers`, {
    method: 'POST',
    headers: kitHeaders(apiKey),
    body: JSON.stringify({
      email_address: email,
      ...(referrer ? { referrer } : {}),
    }),
  });

  if (response.ok || response.status === 200 || response.status === 201) {
    return { ok: true };
  }

  let data: unknown;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  const detail = kitErrorMessage(data, 'Could not subscribe. Try again.');
  if (response.status === 422 && /already/i.test(detail)) {
    return { ok: true };
  }

  return { ok: false, status: response.status, detail };
}

export async function POST(request: Request) {
  const limited = apiRateLimitResponse(request, { name: 'newsletter', limit: 10 });
  if (limited) return limited;

  const apiKey = process.env.KIT_API_KEY?.trim();
  const formId = process.env.KIT_FORM_ID?.trim();
  if (!apiKey || !formId) {
    return NextResponse.json(
      { error: 'Newsletter signup is not configured yet. Try again soon.' },
      { status: 503 },
    );
  }

  let body: { email?: string; source?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400 });
  }

  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: 'Enter a valid email address.' }, { status: 400 });
  }

  const source =
    typeof body.source === 'string' && body.source.trim() ? body.source.trim().slice(0, 64) : 'website';

  const referrer = request.headers.get('referer') ?? undefined;
  const siteOrigin = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, '');
  const referrerWithSource =
    referrer ??
    (siteOrigin ? `${siteOrigin}/?newsletter_source=${encodeURIComponent(source)}` : undefined);

  const upsert = await upsertKitSubscriber(apiKey, email, source);
  if (!upsert.ok) {
    if (upsert.status === 429) {
      return NextResponse.json({ error: 'Too many signup attempts. Try again later.' }, { status: 429 });
    }
    console.error('Kit subscriber upsert failed', upsert.status, upsert.detail);
    return NextResponse.json(
      { error: upsert.detail },
      { status: upsert.status >= 400 ? upsert.status : 502 },
    );
  }

  const form = await addKitFormSubscriber(apiKey, formId, email, referrerWithSource);
  if (!form.ok) {
    if (form.status === 429) {
      return NextResponse.json({ error: 'Too many signup attempts. Try again later.' }, { status: 429 });
    }
    console.error('Kit form subscribe failed', form.status, form.detail);
    return NextResponse.json(
      { error: form.detail },
      { status: form.status >= 400 ? form.status : 502 },
    );
  }

  return NextResponse.json({ ok: true });
}