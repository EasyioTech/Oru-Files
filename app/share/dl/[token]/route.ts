import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { generateDownloadPresignedUrl } from '@/lib/r2';

export async function GET(
    request: NextRequest,
    { params }: { params: { token: string } }
) {
    try {
        const token = params.token;

        if (!token) {
            return NextResponse.json({ error: 'Missing token' }, { status: 400 });
        }

        // 1. Find the link (and include file metadata)
        const shareLink = await prisma.fileShareLink.findUnique({
            where: { token },
            include: { file: true },
        });

        if (!shareLink) {
            return NextResponse.json({ error: 'Invalid or expired link' }, { status: 404 });
        }

        // 2. Check Expiration
        if (shareLink.expiresAt && new Date() > shareLink.expiresAt) {
            return NextResponse.json({ error: 'Link has expired' }, { status: 410 });
        }

        // 3. Generate R2 Presigned Download URL
        const downloadUrl = await generateDownloadPresignedUrl(shareLink.file.r2Key);

        // 4. Redirect to the R2 URL
        return NextResponse.redirect(downloadUrl);

    } catch (error: any) {
        console.error('Public download error:', error);
        return NextResponse.json(
            { error: 'Failed to process download link' },
            { status: 500 }
        );
    }
}
