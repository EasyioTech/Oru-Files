import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { listKeys, deleteFile } from '@/lib/r2';
import { env } from '@/lib/env';

/**
 * Storage Reconciliation Job
 * 1. Validates CRON_SECRET
 * 2. Fetches all file keys from R2
 * 3. Fetches all file keys from DB
 * 4. Identifies and deletes R2 objects not in DB (orphans)
 * 5. Returns report
 */
export async function POST(request: NextRequest) {
    try {
        // 1. Authorization Check
        const authHeader = request.headers.get('Authorization');
        if (authHeader !== `Bearer ${env.CRON_SECRET}`) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        // 2. Fetch all keys from R2
        console.log('Starting S3/R2 listing...');
        const r2Keys = await listKeys();
        console.log(`Found ${r2Keys.length} files in R2.`);

        // 3. Fetch all r2Keys from DB
        // We only need the r2Key field
        const dbFiles = await prisma.fileMetadata.findMany({
            select: {
                r2Key: true,
            },
        });
        const dbKeys = new Set(dbFiles.map((f: { r2Key: string }) => f.r2Key));
        console.log(`Found ${dbKeys.size} files in Database.`);

        // 4. Find Orphans (In R2 but not in DB)
        const orphans = r2Keys.filter(key => !dbKeys.has(key));
        console.log(`Found ${orphans.length} orphaned files.`);

        // 5. Delete Orphans
        const deletedKeys: string[] = [];
        const failedKeys: string[] = [];

        // Process deletions in parallel with concurrency limit if needed, 
        // but for simplicity/reliability loop with await here or use Promise.all
        // Using Promise.allSettled to track successes/failures
        const deletePromises = orphans.map(async (key) => {
            try {
                await deleteFile(key);
                return { status: 'fulfilled', key };
            } catch (error) {
                console.error(`Failed to delete ${key}:`, error);
                return { status: 'rejected', key, error };
            }
        });

        const results = await Promise.allSettled(deletePromises);

        results.forEach((result) => {
            if (result.status === 'fulfilled' && 'key' in result.value) { // TS check for fulfilled value
                deletedKeys.push((result.value as any).key);
            } else if (result.status === 'rejected') {
                // logic to extract key if we passed it in rejection, otherwise just count
            }
        });

        // Simpler loop for result processing since Promise.allSettled types can be tricky
        // Let's refine the deletion loop for clarity
        const deletedReport = [];

        for (const key of orphans) {
            try {
                await deleteFile(key);
                deletedReport.push({ key, status: 'deleted' });
            } catch (e: any) {
                deletedReport.push({ key, status: 'failed', error: e.message });
            }
        }

        return NextResponse.json({
            message: 'Cleanup job completed',
            summary: {
                r2Total: r2Keys.length,
                dbTotal: dbKeys.size,
                orphansFound: orphans.length,
                orphansDeleted: deletedReport.filter(i => i.status === 'deleted').length,
                errors: deletedReport.filter(i => i.status === 'failed').length,
            },
            details: deletedReport
        });

    } catch (error: any) {
        console.error('Cleanup job failed:', error);
        return NextResponse.json(
            { error: error.message || 'Internal Server Error' },
            { status: 500 }
        );
    }
}
