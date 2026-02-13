import { prisma } from './prisma';
import { getUserWorkspaceRole } from './rbac';

/**
 * Get all workspaces for a user with their roles
 */
export async function getUserWorkspacesWithRoles(userId: string) {
    const workspaces = await prisma.userWorkspaceRole.findMany({
        where: { userId },
        include: {
            workspace: {
                include: {
                    _count: {
                        select: {
                            files: true,
                            userWorkspaceRoles: true,
                        },
                    },
                },
            },
        },
        orderBy: {
            createdAt: 'desc',
        },
    });

    return workspaces.map((uwr: typeof workspaces[number]) => ({
        id: uwr.workspace.id,
        name: uwr.workspace.name,
        slug: uwr.workspace.slug,
        role: uwr.role,
        fileCount: uwr.workspace._count.files,
        memberCount: uwr.workspace._count.userWorkspaceRoles,
        createdAt: uwr.workspace.createdAt,
    }));
}

/**
 * Validate workspace access and return workspace data
 * Throws an error if the user doesn't have access
 */
export async function validateWorkspaceAccess(userId: string, workspaceId: string) {
    const role = await getUserWorkspaceRole(userId, workspaceId);

    if (!role) {
        throw new Error('Access denied: Not a member of this workspace');
    }

    const workspace = await prisma.workspace.findUnique({
        where: { id: workspaceId },
    });

    if (!workspace) {
        throw new Error('Workspace not found');
    }

    return { workspace, role };
}

/**
 * Switch active workspace for a user
 * This could be stored in session or a separate cookie
 */
export async function switchWorkspace(userId: string, workspaceId: string) {
    const { workspace, role } = await validateWorkspaceAccess(userId, workspaceId);

    return {
        workspaceId: workspace.id,
        workspaceName: workspace.name,
        role,
    };
}
