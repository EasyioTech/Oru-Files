import { prisma } from './prisma';

export enum Permission {
    VIEW_FILES = 'VIEW_FILES',
    UPLOAD_FILES = 'UPLOAD_FILES',
    DELETE_FILES = 'DELETE_FILES',
    MANAGE_USERS = 'MANAGE_USERS',
    DELETE_WORKSPACE = 'DELETE_WORKSPACE',
}

export type Role = 'VIEWER' | 'EDITOR' | 'ADMIN';

/**
 * Permission matrix defining what each role can do
 */
const rolePermissions: Record<Role, Permission[]> = {
    VIEWER: [Permission.VIEW_FILES],
    EDITOR: [Permission.VIEW_FILES, Permission.UPLOAD_FILES, Permission.DELETE_FILES],
    ADMIN: [
        Permission.VIEW_FILES,
        Permission.UPLOAD_FILES,
        Permission.DELETE_FILES,
        Permission.MANAGE_USERS,
        Permission.DELETE_WORKSPACE,
    ],
};

/**
 * Get a user's role in a specific workspace
 * @returns The user's role or null if not a member
 */
export async function getUserWorkspaceRole(
    userId: string,
    workspaceId: string
): Promise<Role | null> {
    const userWorkspaceRole = await prisma.userWorkspaceRole.findUnique({
        where: {
            userId_workspaceId: {
                userId,
                workspaceId,
            },
        },
    });

    return userWorkspaceRole?.role || null;
}

/**
 * Check if a role has permission to perform an action
 */
export function canPerformAction(role: Role, permission: Permission): boolean {
    return rolePermissions[role].includes(permission);
}

/**
 * Require that a user has a specific minimum role in a workspace
 * Throws an error if the user doesn't have sufficient permissions
 */
export async function requireWorkspaceRole(
    userId: string,
    workspaceId: string,
    requiredPermission: Permission
): Promise<Role> {
    const role = await getUserWorkspaceRole(userId, workspaceId);

    if (!role) {
        throw new Error('User is not a member of this workspace');
    }

    if (!canPerformAction(role, requiredPermission)) {
        throw new Error(`Insufficient permissions. Required: ${requiredPermission}`);
    }

    return role;
}

/**
 * Check if a user is a member of a workspace
 */
export async function isWorkspaceMember(
    userId: string,
    workspaceId: string
): Promise<boolean> {
    const role = await getUserWorkspaceRole(userId, workspaceId);
    return role !== null;
}

/**
 * Get all workspaces a user belongs to
 */
export async function getUserWorkspaces(userId: string) {
    const userWorkspaceRoles = await prisma.userWorkspaceRole.findMany({
        where: { userId },
        include: {
            workspace: true,
        },
        orderBy: {
            createdAt: 'desc',
        },
    });

    return userWorkspaceRoles.map((uwr) => ({
        ...uwr.workspace,
        role: uwr.role,
    }));
}

/**
 * Get total storage used by a user across all workspaces
 */
export async function getUserStorageUsage(userId: string): Promise<bigint> {
    const result = await prisma.fileMetadata.aggregate({
        where: { uploadedBy: userId },
        _sum: {
            size: true,
        },
    });

    return result._sum.size || BigInt(0);
}
