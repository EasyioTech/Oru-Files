'use client';

interface Workspace {
    id: string;
    name: string;
    role: string;
}

interface WorkspaceSelectorProps {
    workspaces: Workspace[];
    currentWorkspaceId: string;
    onWorkspaceChange: (workspaceId: string) => void;
}

export default function WorkspaceSelector({
    workspaces,
    currentWorkspaceId,
    onWorkspaceChange,
}: WorkspaceSelectorProps) {
    return (
        <select
            value={currentWorkspaceId}
            onChange={(e) => onWorkspaceChange(e.target.value)}
            className="block w-64 rounded-md border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm px-3 py-2"
        >
            {workspaces.map((workspace) => (
                <option key={workspace.id} value={workspace.id}>
                    {workspace.name} ({workspace.role})
                </option>
            ))}
        </select>
    );
}
