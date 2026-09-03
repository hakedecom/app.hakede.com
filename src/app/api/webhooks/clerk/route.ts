import {
  deleteBusinessMembershipRecord,
  deleteBusinessRecord,
  deleteUserRecord,
  upsertBusinessMembershipRecord,
  upsertBusinessRecord,
  upsertUserRecord
} from '@/lib/db/sync';
import type { WebhookEvent } from '@clerk/nextjs/server';
import { NextRequest, NextResponse } from 'next/server';
import { verifyWebhook } from '@clerk/nextjs/webhooks';

export async function POST(request: NextRequest) {
  const signingSecret = process.env.CLERK_WEBHOOK_SIGNING_SECRET ?? process.env.WEBHOOK_SECRET;

  if (!signingSecret) {
    return NextResponse.json(
      { error: 'CLERK_WEBHOOK_SIGNING_SECRET is not configured' },
      { status: 500 }
    );
  }

  let event: WebhookEvent;

  try {
    event = await verifyWebhook(request, { signingSecret });
  } catch (error) {
    console.error('Invalid Clerk webhook signature', error);

    return NextResponse.json({ error: 'Invalid webhook signature' }, { status: 400 });
  }

  try {
    switch (event.type) {
      case 'user.created':
      case 'user.updated':
        await upsertUserRecord(event.data.id);
        break;
      case 'user.deleted':
        if (event.data.id) {
          await deleteUserRecord(event.data.id);
        }
        break;
      case 'organization.created':
      case 'organization.updated':
        await upsertBusinessRecord({
          clerkId: event.data.id
        });
        break;
      case 'organization.deleted':
        if (event.data.id) {
          await deleteBusinessRecord(event.data.id);
        }
        break;
      case 'organizationMembership.created':
      case 'organizationMembership.updated':
        await upsertBusinessMembershipRecord({
          clerkMembershipId: event.data.id,
          clerkUserId: event.data.public_user_data.user_id,
          clerkOrgId: event.data.organization.id,
          role: event.data.role
        });
        break;
      case 'organizationMembership.deleted':
        await deleteBusinessMembershipRecord({
          clerkMembershipId: event.data.id,
          clerkUserId: event.data.public_user_data.user_id,
          clerkOrgId: event.data.organization.id
        });
        break;
      default:
        break;
    }
  } catch (error) {
    console.error('Failed to process Clerk webhook event', event.type, error);

    return NextResponse.json({ error: 'Webhook processing failed' }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
