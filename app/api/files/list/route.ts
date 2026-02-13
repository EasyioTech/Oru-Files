import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { requireWorkspaceRole, Permission } from '@/lib/rbac';
import { prisma } from '@/lib/prisma';

export async function GET(request: NextRequest) {
    try {
        // 1. Authenticate user
        const session = await requireAuth();

        // 2. Get workspace ID from query params
        const searchParams = request.nextUrl.searchParams;
        const workspaceId = searchParams.get('workspaceId');

        if (!workspaceId) {
            return NextResponse.json({ error: 'Missing workspaceId parameter' }, { status: 400 });
        }

        // 3. Check workspace permissions (requires at least VIEWER)
        await requireWorkspaceRole(session.userId, workspaceId, Permission.VIEW_FILES);

        // 4. Fetch files in workspace
        const files = await prisma.fileMetadata.findMany({
            where: { workspaceId },
            include: {
                uploader: {
                    select: {
                        id: true,
                        name: true,
                        email: true,
                    },
                },
            },
            orderBy: {
                createdAt: 'desc',
            },
        });

        // 5. Return files with converted BigInt to string
        const filesResponse = files.map((file) => ({
            id: file.id,
            name: file.name,
            path: file.path,
            size: file.size.toString(),
            mimeType: file.mimeType,
            uploadedBy: file.uploader,
            createdAt: file.createdAt.toISOString(),
            updatedAt: file.updatedAt.toISOString(),
        }));

        return NextResponse.json({ files: filesResponse });
    } catch (error: any) {
        console.error('File list error:', error);
        return NextResponse.json(
            { error: error.message || 'Failed to fetch files' },
            { status: error.message.includes('permission') ? 403 : 500 }
        );
    }
}
