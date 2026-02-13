import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { getUserWorkspaces } from '@/lib/rbac';

export async function POST(request: NextRequest) {
    try {
        // 1. Authenticate user
        const session = await requireAuth();
        const { fileId, targetEmail, permission = 'VIEW' } = await request.json();

        if (!fileId || !targetEmail) {
            return NextResponse.json({ error: 'Missing fileId or targetEmail' }, { status: 400 });
        }

        // 2. Validate File Ownership (Can only share your own personal files)
        const file = await prisma.fileMetadata.findUnique({
            where: { id: fileId },
        });

        if (!file) {
            return NextResponse.json({ error: 'File not found' }, { status: 404 });
        }

        if (file.uploadedBy !== session.userId) {
            return NextResponse.json({ error: 'You can only share your own files' }, { status: 403 });
        }

        if (file.workspaceId) {
            return NextResponse.json({ error: 'Workspace files are already shared with workspace members. Move file to personal storage to share individually.' }, { status: 400 });
        }

        // 3. Find Target User
        const targetUser = await prisma.user.findUnique({
            where: { email: targetEmail },
        });

        if (!targetUser) {
            return NextResponse.json({ error: 'User not found' }, { status: 404 });
        }

        if (targetUser.id === session.userId) {
            return NextResponse.json({ error: 'Cannot share file with yourself' }, { status: 400 });
        }

        // 4. Security Constraint: Check if users share a workspace
        // Effectively: Intersection of MyWorkspaces AND TargetWorkspaces must not be empty
        const myWorkspaces = await getUserWorkspaces(session.userId);
        const targetWorkspaces = await getUserWorkspaces(targetUser.id);

        const myWorkspaceIds = new Set(myWorkspaces.map((w: { id: string }) => w.id));
        const hasCommonWorkspace = targetWorkspaces.some((w: { id: string }) => myWorkspaceIds.has(w.id));

        if (!hasCommonWorkspace) {
            return NextResponse.json({ error: 'You can only share files with colleagues in your workspaces' }, { status: 403 });
        }

        // 5. Create Share Record
        const share = await prisma.fileShare.upsert({
            where: {
                fileId_sharedWithUserId: {
                    fileId,
                    sharedWithUserId: targetUser.id,
                },
            },
            update: {
                permission,
            },
            create: {
                fileId,
                sharedWithUserId: targetUser.id,
                permission,
            },
        });

        return NextResponse.json({ message: 'File shared successfully', share });

    } catch (error: any) {
        console.error('Share error:', error);
        return NextResponse.json(
            { error: error.message || 'Failed to share file' },
            { status: 500 }
        );
    }
}
