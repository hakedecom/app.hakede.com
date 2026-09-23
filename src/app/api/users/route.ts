// ============================================================
// Route Handler — Users (list + create)
// ============================================================
// Used with Pattern 2 (Route Handlers + ORM) or Pattern 3 (BFF).
//
// BFF (proxy): Replace with fetch to your external backend
//   const res = await fetch(`${BACKEND_URL}/users?${searchParams}`, {
//     headers: { Authorization: `Bearer ${token}` }
//   })
//   return NextResponse.json(await res.json())
//
// Current: Mock (in-memory fake data for demo/prototyping)
// ============================================================

import { NextRequest, NextResponse } from 'next/server';

function removedRoute() {
  return NextResponse.json({ error: 'Route unavailable.' }, { status: 404 });
}

export async function GET(_request: NextRequest) {
  return removedRoute();
}
export async function POST(_request: NextRequest) {
  return removedRoute();
}
