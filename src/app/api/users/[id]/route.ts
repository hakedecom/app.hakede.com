// ============================================================
// Route Handler — Single User (update + delete)
// ============================================================
// See src/app/api/users/route.ts for pattern documentation.
// ============================================================

import { NextRequest, NextResponse } from 'next/server';

type Params = { params: Promise<{ id: string }> };

function removedRoute() {
  return NextResponse.json({ error: 'Route unavailable.' }, { status: 404 });
}

export async function PUT(_request: NextRequest, _context: Params) {
  return removedRoute();
}

export async function DELETE(_request: NextRequest, _context: Params) {
  return removedRoute();
}
