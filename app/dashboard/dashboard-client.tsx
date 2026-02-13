'use client';

import { useState, useEffect } from 'react';
import { SessionPayload } from '@/lib/auth';
import FileList from '@/components/FileList';
import UploadModal from '@/components/UploadModal';
import WorkspaceSelector from '@/components/WorkspaceSelector';

interface Workspace {
    id: string;
    name: string;
    slug: string;
    role: string;
    fileCount: number;
    memberCount: number;
    createdAt: Date;
}

interface DashboardClientProps {
    session: SessionPayload;
    workspaces: Workspace[];
    defaultWorkspaceId: string;
}

export default function DashboardClient({
    session,
    workspaces,
    defaultWorkspaceId,
}: DashboardClientProps) {
    const [currentWorkspaceId, setCurrentWorkspaceId] = useState(defaultWorkspaceId);
    const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
    const [refreshTrigger, setRefreshTrigger] = useState(0);

    const currentWorkspace = workspaces.find((w) => w.id === currentWorkspaceId);

    const handleLogout = async () => {
        try {
            await fetch('/api/auth/logout', { method: 'POST' });
            window.location.href = '/login';
        } catch (error) {
            console.error('Logout failed:', error);
        }
    };

    const handleUploadComplete = () => {
        setIsUploadModalOpen(false);
        setRefreshTrigger((prev) => prev + 1);
    };

    const canUpload = currentWorkspace?.role === 'EDITOR' || currentWorkspace?.role === 'ADMIN';

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
            {/* Header */}
            <header className="bg-white dark:bg-gray-800 shadow">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-4">
                            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
                                Oru Files
                            </h1>
                            <WorkspaceSelector
                                workspaces={workspaces}
                                currentWorkspaceId={currentWorkspaceId}
                                onWorkspaceChange={setCurrentWorkspaceId}
                            />
                        </div>

                        <div className="flex items-center space-x-4">
                            <span className="text-sm text-gray-600 dark:text-gray-400">
                                {session.name}
                            </span>
                            <button
                                onClick={handleLogout}
                                className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white"
                            >
                                Logout
                            </button>
                        </div>
                    </div>
                </div>
            </header>

            {/* Main Content */}
            <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                <div className="mb-6 flex items-center justify-between">
                    <div>
                        <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                            {currentWorkspace?.name}
                        </h2>
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                            {currentWorkspace?.fileCount} files · {currentWorkspace?.memberCount} members ·
                            Role: <span className="font-medium">{currentWorkspace?.role}</span>
                        </p>
                    </div>

                    {canUpload && (
                        <button
                            onClick={() => setIsUploadModalOpen(true)}
                            className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
                        >
                            <svg
                                className="mr-2 h-5 w-5"
                                fill="none"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth="2"
                                viewBox="0 0 24 24"
                                stroke="currentColor"
                            >
                                <path d="M12 4v16m8-8H4"></path>
                            </svg>
                            Upload File
                        </button>
                    )}
                </div>

                <FileList
                    workspaceId={currentWorkspaceId}
                    role={currentWorkspace?.role || 'VIEWER'}
                    refreshTrigger={refreshTrigger}
                    onRefresh={() => setRefreshTrigger((prev) => prev + 1)}
                />
            </main>

            {/* Upload Modal */}
            {isUploadModalOpen && (
                <UploadModal
                    workspaceId={currentWorkspaceId}
                    onClose={() => setIsUploadModalOpen(false)}
                    onUploadComplete={handleUploadComplete}
                />
            )}
        </div>
    );
}
