import { SignJWT, jwtVerify } from 'jose';
import { env } from './env';
import { cookies } from 'next/headers';

const JWT_SECRET = new TextEncoder().encode(env.JWT_SECRET);
const SESSION_DURATION = 7 * 24 * 60 * 60; // 7 days in seconds

export interface SessionPayload {
    userId: string;
    email: string;
    name: string;
    oauthId: string;
    iat: number;
    exp: number;
}

/**
 * Create a JWT session token for the authenticated user
 */
export async function createSession(user: {
    id: string;
    email: string;
    name: string;
    oauthId: string;
}): Promise<string> {
    const token = await new SignJWT({
        userId: user.id,
        email: user.email,
        name: user.name,
        oauthId: user.oauthId,
    })
        .setProtectedHeader({ alg: 'HS256' })
        .setIssuedAt()
        .setExpirationTime(Math.floor(Date.now() / 1000) + SESSION_DURATION)
        .sign(JWT_SECRET);

    return token;
}

/**
 * Verify and decode a JWT session token
 * Returns null if the token is invalid or expired
 */
export async function verifySession(token: string): Promise<SessionPayload | null> {
    try {
        const { payload } = await jwtVerify(token, JWT_SECRET);
        return payload as SessionPayload;
    } catch (error) {
        console.error('Session verification failed:', error);
        return null;
    }
}

/**
 * Get the current session from cookies
 * Server-side only
 */
export async function getSession(): Promise<SessionPayload | null> {
    const cookieStore = await cookies();
    const token = cookieStore.get('session')?.value;

    if (!token) {
        return null;
    }

    return verifySession(token);
}

/**
 * Require authentication - throws an error if the user is not authenticated
 * Use in Server Components and API Routes
 */
export async function requireAuth(): Promise<SessionPayload> {
    const session = await getSession();

    if (!session) {
        throw new Error('Unauthorized');
    }

    return session;
}

/**
 * Set the session cookie
 */
export async function setSessionCookie(token: string) {
    const cookieStore = await cookies();
    cookieStore.set('session', token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: SESSION_DURATION,
        path: '/',
    });
}

/**
 * Clear the session cookie (logout)
 */
export async function clearSessionCookie() {
    const cookieStore = await cookies();
    cookieStore.delete('session');
}
