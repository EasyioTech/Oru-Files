import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { createSession, setSessionCookie } from '@/lib/auth';

/**
 * OAuth Callback Handler (Mock Implementation)
 * 
 * In production, this would:
 * 1. Exchange the authorization code for an access token
 * 2. Use the access token to fetch user info from the OAuth provider
 * 3. Create or update the user in the database
 * 4. Create a session token and set a secure cookie
 * 
 * For now, we accept a mock code and create a test user
 */
export async function GET(request: NextRequest) {
    const searchParams = request.nextUrl.searchParams;
    const code = searchParams.get('code');

    if (!code) {
        return NextResponse.json({ error: 'Missing authorization code' }, { status: 400 });
    }

    try {
        // Mock: In production, exchange code for token and fetch user info
        // For now, we'll create a mock user based on the code
        const mockUserData = {
            oauthId: `oauth_${code}_${Date.now()}`,
            email: `user_${code}@example.com`,
            name: `Test User ${code.substring(0, 4)}`,
        };

        // Check if user exists, create if not
        let user = await prisma.user.findUnique({
            where: { email: mockUserData.email },
        });

        if (!user) {
            user = await prisma.user.create({
                data: mockUserData,
            });

            // Create a default workspace for new users
            const workspace = await prisma.workspace.create({
                data: {
                    name: `${user.name}'s Workspace`,
                    slug: `workspace-${user.id.substring(0, 8)}`,
                },
            });

            // Add user as admin of their workspace
            await prisma.userWorkspaceRole.create({
                data: {
                    userId: user.id,
                    workspaceId: workspace.id,
                    role: 'ADMIN',
                },
            });
        }

        // Create session token
        const sessionToken = await createSession({
            id: user.id,
            email: user.email,
            name: user.name,
            oauthId: user.oauthId,
        });

        // Set session cookie
        await setSessionCookie(sessionToken);

        // Redirect to dashboard
        return NextResponse.redirect(new URL('/dashboard', request.url));
    } catch (error) {
        console.error('OAuth callback error:', error);
        return NextResponse.json(
            { error: 'Authentication failed' },
            { status: 500 }
        );
    }
}
