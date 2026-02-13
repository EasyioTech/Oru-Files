import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { requireWorkspaceRole, Permission } from '@/lib/rbac';
import { deleteFile } from '@/lib/r2';
import { prisma } from '@/lib/prisma';

export async function DELETE(request: NextRequest) {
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
            await requireWorkspaceRole(session.userId, file.workspaceId, Permission.DELETE_FILES);
        } else {
            // Personal File: Only owner can delete
            if (file.uploadedBy !== session.userId) {
                return NextResponse.json({ error: 'Only the owner can delete this file' }, { status: 403 });
            }
        }

        // 5. Delete file from R2
        await deleteFile(file.r2Key);

        // 6. Delete file metadata from database
        await prisma.fileMetadata.delete({
            where: { id: fileId },
        });

        // 7. Return success
        return NextResponse.json({
            message: 'File deleted successfully',
            fileId: file.id,
        });
    } catch (error: any) {
        console.error('File delete error:', error);
        return NextResponse.json(
            { error: error.message || 'Failed to delete file' },
            { status: error.message.includes('permission') ? 403 : 500 }
        );
    }
}
