import { requireAuth, clearSessionCookie } from '@/lib/auth';
import { NextResponse } from 'next/server';

export async function POST() {
    try {
        // Verify user is authenticated
        await requireAuth();

        // Clear the session cookie
        await clearSessionCookie();

        return NextResponse.json({ message: 'Logged out successfully' });
    } catch (error) {
        return NextResponse.json({ error: 'Logout failed' }, { status: 500 });
    }
}
