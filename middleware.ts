import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { verifySession } from './lib/auth';

// Define protected routes that require authentication
const protectedRoutes = ['/dashboard', '/api/files', '/api/workspaces'];

export async function middleware(request: NextRequest) {
    const path = request.nextUrl.pathname;

    // Check if the current path is protected
    const isProtectedRoute = protectedRoutes.some(route => path.startsWith(route));

    if (isProtectedRoute) {
        const sessionCookie = request.cookies.get('session');

        // If no session cookie, redirect to login
        if (!sessionCookie) {
            return NextResponse.redirect(new URL('/login', request.url));
        }

        // Verify the session token
        const session = await verifySession(sessionCookie.value);

        if (!session) {
            // Invalid session, clear cookie and redirect to login
            const response = NextResponse.redirect(new URL('/login', request.url));
            response.cookies.delete('session');
            return response;
        }

        // Session is valid, allow the request to proceed
        return NextResponse.next();
    }

    // Not a protected route, allow access
    return NextResponse.next();
}

export const config = {
    matcher: [
        /*
         * Match all request paths except for the ones starting with:
         * - _next/static (static files)
         * - _next/image (image optimization files)
         * - favicon.ico (favicon file)
         * - public folder
         */
        '/((?!_next/static|_next/image|favicon.ico|public).*)',
    ],
};
