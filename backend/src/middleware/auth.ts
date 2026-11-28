import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'fallback_secret';

export interface AuthRequest extends Request {
    user?: {
        id: string;
        email: string;
        role: string;
    }
}

const readCookie = (header: string | undefined, name: string): string | null => {
    if (!header) return null;
    for (const part of header.split(';')) {
        const [key, ...rest] = part.trim().split('=');
        if (key === name) {
            try { return decodeURIComponent(rest.join('=')); } catch { return rest.join('='); }
        }
    }
    return null;
};

export function requireAuth(req: AuthRequest, res: Response, next: NextFunction) {
    const authHeader = req.headers.authorization;
    // Prefer the explicit Bearer token (mobile clients), but also accept the
    // HttpOnly cookie issued to the web app.
    const token = authHeader?.startsWith('Bearer ')
        ? authHeader.split(' ')[1]
        : readCookie(req.headers.cookie, 'auth_token');

    if (!token) {
        return res.status(401).json({ error: 'Unauthorized: Missing or invalid token' });
    }

    try {
        const decoded = jwt.verify(token, JWT_SECRET) as any;
        req.user = decoded;
        next();
    } catch (error) {
        return res.status(401).json({ error: 'Unauthorized: Invalid token' });
    }
}

export function requireAdmin(req: AuthRequest, res: Response, next: NextFunction) {
    // First, run requireAuth. We can't easily chain middleware linearly in Express inside a middleware function manually unless we call it.
    requireAuth(req, res, () => {
        if (req.user?.role !== 'admin') {
            return res.status(403).json({ error: 'Forbidden: Admin access required' });
        }
        next();
    });
}
