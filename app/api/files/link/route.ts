import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { requireWorkspaceRole, Permission } from '@/lib/rbac';
import { prisma } from '@/lib/prisma';
import crypto from 'crypto';

export async function POST(request: NextRequest) {
    try {
        // 1. Authenticate user
        const session = await requireAuth();

        // 2. Parse body
        const body = await request.json();
        const { fileId, expiresInDays } = body;

        if (!fileId) {
            return NextResponse.json({ error: 'Missing fileId' }, { status: 400 });
        }

        // 3. Fetch file to check ownership/permissions
        const file = await prisma.fileMetadata.findUnique({
            where: { id: fileId },
        });

        if (!file) {
            return NextResponse.json({ error: 'File not found' }, { status: 404 });
        }

        // 4. Check permissions
        if (file.workspaceId) {
            // Workspace file: Check if user has SHARE/EDIT permissions (using VIEW for now as a base, but ideally explicit SHARE permission)
            // For now, let's say requiring EDITOR role to create public links for workspace files is safer
            await requireWorkspaceRole(session.userId, file.workspaceId, Permission.UPLOAD_FILES); // Reusing UPLOAD/EDIT role
        } else {
            // Personal file: Only owner
            if (file.uploadedBy !== session.userId) {
                return NextResponse.json({ error: 'Only the owner can share this file' }, { status: 403 });
            }
        }

        // 5. Generate Token
        const token = crypto.randomUUID();

        // 6. Calculate Expiration
        let expiresAt = null;
        if (expiresInDays) {
            expiresAt = new Date();
            expiresAt.setDate(expiresAt.getDate() + parseInt(expiresInDays));
        } else {
            // Default 7 days if not specified? Or permanent?
            // Let's default to 7 days for security unless explicitly requested otherwise
            expiresAt = new Date();
            expiresAt.setDate(expiresAt.getDate() + 7);
        }

        // 7. Create Link Record
        const link = await prisma.fileShareLink.create({
            data: {
                fileId,
                token,
                expiresAt,
            },
        });

        // 8. Return the full URL
        const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
        const publicUrl = `${appUrl}/share/dl/${token}`;

        return NextResponse.json({
            link: publicUrl,
            expiresAt,
            token: link.token
        });

    } catch (error: any) {
        console.error('Generate link error:', error);
        return NextResponse.json(
            { error: error.message || 'Failed to generate link' },
            { status: 500 }
        );
    }
}
