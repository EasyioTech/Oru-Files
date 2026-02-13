import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { requireWorkspaceRole, Permission } from '@/lib/rbac';
import { generateDownloadPresignedUrl } from '@/lib/r2';
import { prisma } from '@/lib/prisma';

export async function GET(request: NextRequest) {
    try {
        // 1. Authenticate user
        const session = await requireAuth();

        // 2. Get file ID from query params
        const searchParams = request.nextUrl.searchParams;
        const fileId = searchParams.get('fileId');

        if (!fileId) {
            return NextResponse.json({ error: 'Missing fileId parameter' }, { status: 400 });
        }

        // 3. Fetch file metadata
        const file = await prisma.fileMetadata.findUnique({
            where: { id: fileId },
        });

        if (!file) {
            return NextResponse.json({ error: 'File not found' }, { status: 404 });
        }

        // 4. Check permissions
        if (file.workspaceId) {
            // Workspace File
            await requireWorkspaceRole(session.userId, file.workspaceId, Permission.VIEW_FILES);
        } else {
            // Personal File
            const isOwner = file.uploadedBy === session.userId;

            // If not owner, check for share record
            if (!isOwner) {
                const share = await prisma.fileShare.findUnique({
                    where: {
                        fileId_sharedWithUserId: {
                            fileId: file.id,
                            sharedWithUserId: session.userId,
                        },
                    },
                });

                if (!share) {
                    return NextResponse.json({ error: 'You do not have permission to view this file' }, { status: 403 });
                }
            }
        }

        // 5. Generate presigned download URL
        const downloadUrl = await generateDownloadPresignedUrl(file.r2Key);

        // 6. Return download URL
        return NextResponse.json({
            downloadUrl,
            filename: file.name,
            size: file.size.toString(),
            mimeType: file.mimeType,
        });
    } catch (error: any) {
        console.error('File download error:', error);
        return NextResponse.json(
            { error: error.message || 'Failed to generate download URL' },
            { status: error.message.includes('permission') ? 403 : 500 }
        );
    }
}
