import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { requireWorkspaceRole, Permission } from '@/lib/rbac';
import { prisma } from '@/lib/prisma';

export async function GET(request: NextRequest) {
    try {
        // 1. Authenticate user
        const session = await requireAuth();

        // 2. Get workspace ID and pagination params
        const searchParams = request.nextUrl.searchParams;
        const workspaceId = searchParams.get('workspaceId');
        const page = parseInt(searchParams.get('page') || '1');
        const limit = parseInt(searchParams.get('limit') || '10');
        const skip = (page - 1) * limit;

        if (workspaceId) {
            // Workspace Mode
            // 3. Check workspace permissions (requires at least VIEWER)
            await requireWorkspaceRole(session.userId, workspaceId, Permission.VIEW_FILES);

            // 4. Fetch files in workspace with pagination
            const [files, totalFiles] = await Promise.all([
                prisma.fileMetadata.findMany({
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
                    skip,
                    take: limit,
                }),
                prisma.fileMetadata.count({
                    where: { workspaceId },
                }),
            ]);

            return NextResponse.json({
                files: formatFiles(files),
                pagination: {
                    page,
                    limit,
                    total: totalFiles,
                    totalPages: Math.ceil(totalFiles / limit),
                },
            });

        } else {
            // Personal & Shared Mode
            // Fetch:
            // 1. Files uploaded by me with NO workspaceId
            // 2. Files shared with me via FileShare

            const whereClause = {
                OR: [
                    { uploadedBy: session.userId, workspaceId: null }, // My personal files
                    { shares: { some: { sharedWithUserId: session.userId } } } // Shared with me
                ]
            };

            const [files, totalFiles] = await Promise.all([
                prisma.fileMetadata.findMany({
                    where: whereClause,
                    include: {
                        uploader: {
                            select: {
                                id: true,
                                name: true,
                                email: true,
                            },
                        },
                        shares: {
                            where: { sharedWithUserId: session.userId },
                            select: { permission: true }
                        }
                    },
                    orderBy: {
                        createdAt: 'desc',
                    },
                    skip,
                    take: limit,
                }),
                prisma.fileMetadata.count({
                    where: whereClause,
                }),
            ]);

            return NextResponse.json({
                files: formatFiles(files),
                pagination: {
                    page,
                    limit,
                    total: totalFiles,
                    totalPages: Math.ceil(totalFiles / limit),
                },
            });
        }
    } catch (error: any) {
        console.error('File list error:', error);
        return NextResponse.json(
            { error: error.message || 'Failed to fetch files' },
            { status: error.message.includes('permission') ? 403 : 500 }
        );
    }
}

function formatFiles(files: any[]) {
    return files.map((file) => ({
        id: file.id,
        name: file.name,
        path: file.path,
        size: file.size.toString(),
        mimeType: file.mimeType,
        uploadedBy: file.uploader,
        createdAt: file.createdAt.toISOString(),
        updatedAt: file.updatedAt.toISOString(),
        sharedPermission: file.shares?.[0]?.permission || (file.uploadedBy.id === file.uploader.id ? 'OWNER' : null),
        isPersonal: !file.workspaceId
    }));
}
