import { NextResponse } from 'next/server';
import { getPublicOverview, getStorageDiagnostics } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  const startedAt = Date.now();
  try {
    const overview = await getPublicOverview();
    const diagnostics = getStorageDiagnostics();
    return NextResponse.json(
      {
        ok: true,
        nodeVersion: process.version,
        latencyMs: Date.now() - startedAt,
        totalCompletedIhsans: overview.totalCompletedIhsans,
        openIhsansCount: overview.openOrLatestIhsans.length,
        ...diagnostics,
      },
      {
        headers: {
          'Cache-Control': 'no-store, max-age=0',
        },
      }
    );
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        nodeVersion: process.version,
        latencyMs: Date.now() - startedAt,
        error: error instanceof Error ? error.message : String(error),
        ...getStorageDiagnostics(),
      },
      {
        status: 500,
        headers: {
          'Cache-Control': 'no-store, max-age=0',
        },
      }
    );
  }
}
