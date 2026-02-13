import { env } from '@/lib/env';

export default function LoginPage() {
    const handleLogin = async () => {
        'use server';

        const params = new URLSearchParams({
            client_id: env.OAUTH_CLIENT_ID,
            redirect_uri: env.OAUTH_REDIRECT_URI,
            response_type: 'code',
            scope: 'openid profile email',
        });

        const redirectUrl = `${env.OAUTH_AUTHORIZE_URL}?${params.toString()}`;

        // This will be handled by a form submission to avoid redirect issues
        return redirectUrl;
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800">
            <div className="max-w-md w-full space-y-8 p-10 bg-white dark:bg-gray-800 rounded-xl shadow-2xl">
                <div className="text-center">
                    <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-2">
                        Oru Files
                    </h1>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                        Part of the Oru ERP Suite
                    </p>
                </div>

                <div className="mt-8 space-y-6">
                    <div className="text-center">
                        <h2 className="text-2xl font-semibold text-gray-700 dark:text-gray-200 mb-4">
                            Welcome Back
                        </h2>
                        <p className="text-gray-500 dark:text-gray-400 mb-8">
                            Sign in to access your secure workspace
                        </p>
                    </div>

                    <form action={async () => {
                        'use server';
                        const url = await handleLogin();
                        const { redirect } = await import('next/navigation');
                        redirect(url);
                    }}>
                        <button
                            type="submit"
                            className="group relative w-full flex justify-center py-3 px-4 border border-transparent text-sm font-medium rounded-lg text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition-colors duration-200"
                        >
                            <span className="absolute left-0 inset-y-0 flex items-center pl-3">
                                <svg
                                    className="h-5 w-5 text-indigo-500 group-hover:text-indigo-400"
                                    xmlns="http://www.w3.org/2000/svg"
                                    viewBox="0 0 20 20"
                                    fill="currentColor"
                                    aria-hidden="true"
                                >
                                    <path
                                        fillRule="evenodd"
                                        d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z"
                                        clipRule="evenodd"
                                    />
                                </svg>
                            </span>
                            Login with Oru Account
                        </button>
                    </form>

                    <div className="mt-6 text-center">
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                            Secure file management with workspace-based collaboration
                        </p>
                    </div>
                </div>

                <div className="mt-8 pt-6 border-t border-gray-200 dark:border-gray-700">
                    <div className="flex items-center justify-center space-x-2 text-xs text-gray-500 dark:text-gray-400">
                        <svg
                            className="h-4 w-4"
                            fill="none"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth="2"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                        >
                            <path d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"></path>
                        </svg>
                        <span>Enterprise-grade security</span>
                    </div>
                </div>
            </div>
        </div>
    );
}
