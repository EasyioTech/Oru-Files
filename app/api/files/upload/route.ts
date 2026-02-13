import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { requireWorkspaceRole, Permission, getUserStorageUsage } from '@/lib/rbac';
import { generateUploadPresignedUrl, generateR2Key } from '@/lib/r2';
import { prisma } from '@/lib/prisma';
import { env } from '@/lib/env';

export async function POST(request: NextRequest) {
    try {
        // 1. Authenticate user
        const session = await requireAuth();

        // 2. Parse request body
        const body = await request.json();
        const { workspaceId, filename, fileSize, mimeType, path = '/' } = body;

        // WorkspaceId is now optional for personal files
        if (!filename || !fileSize || !mimeType) {
            return NextResponse.json(
                { error: 'Missing required fields: filename, fileSize, mimeType' },
                { status: 400 }
            );
        }

        // 3. Check permissions
        if (workspaceId) {
            // Workspace file: Requires EDITOR or ADMIN role
            await requireWorkspaceRole(session.userId, workspaceId, Permission.UPLOAD_FILES);
        } else {
            // Personal file: User always has permission to upload to their own space
            // You could enforce a global "can upload" permission here if needed
        }

        // 4. Check storage quota (500GB soft limit per user)
        const currentUsage = await getUserStorageUsage(session.userId);
        const quotaBytes = BigInt(env.STORAGE_QUOTA_GB) * BigInt(1024 * 1024 * 1024);
        const fileSizeBigInt = BigInt(fileSize);

        if (currentUsage + fileSizeBigInt > quotaBytes) {
            const usageGB = Number(currentUsage) / (1024 * 1024 * 1024);
            const quotaGB = Number(quotaBytes) / (1024 * 1024 * 1024);
            return NextResponse.json(
                {
                    error: 'Storage quota exceeded',
                    currentUsage: usageGB.toFixed(2),
                    quota: quotaGB.toFixed(2),
                },
                { status: 413 }
            );
        }

        // 5. Generate unique R2 key (handles personal vs workspace paths)
        const r2Key = generateR2Key(workspaceId || null, filename, session.userId);

        // 6. Generate presigned upload URL
        const uploadUrl = await generateUploadPresignedUrl(r2Key, mimeType);

        // 7. Create file metadata record in database
        const fileMetadata = await prisma.fileMetadata.create({
            data: {
                workspaceId: workspaceId || null,
                name: filename,
                path,
                size: fileSizeBigInt,
                mimeType,
                r2Key,
                uploadedBy: session.userId,
            },
        });

        // 8. Return presigned URL and file metadata
        return NextResponse.json({
            uploadUrl,
            fileId: fileMetadata.id,
            r2Key,
            message: 'Upload URL generated successfully',
        });
    } catch (error: any) {
        console.error('File upload error:', error);
        return NextResponse.json(
            { error: error.message || 'Failed to generate upload URL' },
            { status: error.message.includes('permission') ? 403 : 500 }
        );
    }
}
