import type { WebhookEvent } from '@clerk/nextjs/server';
import { NextRequest, NextResponse } from 'next/server';
import { verifyWebhook } from '@clerk/nextjs/webhooks';
import { internalServiceApiRequest } from '@/lib/internal-api';

export async function POST(request: NextRequest) {
  const signingSecret = process.env.CLERK_WEBHOOK_SIGNING_SECRET ?? process.env.WEBHOOK_SECRET;
  if (!signingSecret)
    return NextResponse.json(
      { error: 'CLERK_WEBHOOK_SIGNING_SECRET is not configured' },
      { status: 500 }
    );

  let event: WebhookEvent;
  try {
    event = await verifyWebhook(request, { signingSecret });
  } catch {
    return NextResponse.json({ error: 'Invalid webhook signature' }, { status: 400 });
  }

  const response = await internalServiceApiRequest('/sync/clerk-webhook', {
    method: 'POST',
    body: JSON.stringify({ type: event.type, data: event.data })
  });
  if (!response.ok)
    return NextResponse.json({ error: 'Webhook processing failed' }, { status: 502 });
  return NextResponse.json({ ok: true });
}
