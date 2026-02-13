import { requireAuth } from '@/lib/auth';
import { getUserWorkspacesWithRoles } from '@/lib/workspace-context';
import { redirect } from 'next/navigation';
import DashboardClient from './dashboard-client';

export default async function DashboardPage() {
    const session = await requireAuth();

    // Get user's workspaces
    const workspaces = await getUserWorkspacesWithRoles(session.userId);

    if (workspaces.length === 0) {
        // If user has no workspaces, something went wrong during onboarding
        // In a real application, you might create a default workspace here
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
                <div className="text-center">
                    <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
                        No Workspaces Found
                    </h1>
                    <p className="text-gray-600 dark:text-gray-400">
                        Please contact support to set up your workspace.
                    </p>
                </div>
            </div>
        );
    }

    // Default to the first workspace
    const defaultWorkspace = workspaces[0];

    return (
        <DashboardClient
            session={session}
            workspaces={workspaces}
            defaultWorkspaceId={defaultWorkspace.id}
        />
    );
}
