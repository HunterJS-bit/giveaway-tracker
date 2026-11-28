import { Router, Response } from 'express';
import { db } from '../db';
import { users } from '../db/schema';
import { eq } from 'drizzle-orm';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { OAuth2Client } from 'google-auth-library';
import { requireAuth, AuthRequest } from '../middleware/auth';
import { asyncHandler, ApiError } from '../middleware/errorHandler';
import nodemailer from 'nodemailer';
import { v4 as uuidv4 } from 'uuid';

const router = Router();

const JWT_SECRET = process.env.JWT_SECRET || 'fallback_secret';
const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID || '');

// The web app uses an HttpOnly cookie so the JWT is never readable by JS.
// `secure` is enabled in production (HTTPS); local HTTP dev still works.
// The token is also returned in the JSON response for non-browser clients
// (e.g. the Flutter app) which manage their own storage.
const authCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax' as const,
  path: '/',
  maxAge: 7 * 24 * 60 * 60 * 1000,
};

const setAuthCookie = (res: Response, token: string) => {
  res.cookie('auth_token', token, authCookieOptions);
};

// Generate ethereal test account for local dev if not provided
let transporter: nodemailer.Transporter;
nodemailer.createTestAccount((err, account) => {
    if (err) {
        console.error('Failed to create a testing account. ' + err.message);
        return;
    }
    transporter = nodemailer.createTransport({
        host: account.smtp.host,
        port: account.smtp.port,
        secure: account.smtp.secure,
        auth: {
            user: account.user,
            pass: account.pass
        }
    });
});

router.post('/register', asyncHandler(async (req, res) => {
    const { email, password } = req.body;
    if (!email || !password) throw new ApiError(400, 'Email and password required');

    const existingUser = await db.select().from(users).where(eq(users.email, email));
    if (existingUser.length > 0) throw new ApiError(400, 'Email already in use');

    const passwordHash = await bcrypt.hash(password, 10);
    const [newUser] = await db.insert(users).values({
        id: uuidv4(),
        email,
        passwordHash,
        role: 'user'
    }).returning({ id: users.id, email: users.email, role: users.role });

    const token = jwt.sign(newUser, JWT_SECRET, { expiresIn: '7d' });
    setAuthCookie(res, token);
    res.status(201).json({ user: newUser, token });
}));

router.post('/login', asyncHandler(async (req, res) => {
    const { email, password } = req.body;
    const [user] = await db.select().from(users).where(eq(users.email, email));
    if (!user || !user.passwordHash) throw new ApiError(400, 'Invalid credentials');

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) throw new ApiError(400, 'Invalid credentials');

    const token = jwt.sign({ id: user.id, email: user.email, role: user.role }, JWT_SECRET, { expiresIn: '7d' });
    setAuthCookie(res, token);
    res.json({ user: { id: user.id, email: user.email, role: user.role }, token });
}));

router.post('/google', asyncHandler(async (req, res) => {
    const { credential } = req.body;
    const ticket = await googleClient.verifyIdToken({
        idToken: credential,
        audience: process.env.GOOGLE_CLIENT_ID,
    });
    const payload = ticket.getPayload();
    if (!payload || !payload.email) throw new ApiError(400, 'Invalid Google Token');

    let [user] = await db.select().from(users).where(eq(users.email, payload.email));
    if (!user) {
        if (payload.sub) {
            [user] = await db.select().from(users).where(eq(users.googleId, payload.sub));
        }

        if (!user) {
            [user] = await db.insert(users).values({
                id: uuidv4(),
                email: payload.email,
                googleId: payload.sub,
                role: 'user'
            }).returning();
        }
    } else if (!user.googleId && payload.sub) {
        await db.update(users).set({ googleId: payload.sub }).where(eq(users.id, user.id));
    }

    const token = jwt.sign({ id: user.id, email: user.email, role: user.role }, JWT_SECRET, { expiresIn: '7d' });
    setAuthCookie(res, token);
    res.json({ user: { id: user.id, email: user.email, role: user.role }, token });
}));

router.post('/logout', (_req, res) => {
    res.clearCookie('auth_token', authCookieOptions);
    res.json({ message: 'Odjavljeni ste' });
});

router.get('/me', requireAuth as any, (req: AuthRequest, res) => {
    res.set('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    res.set('Pragma', 'no-cache');
    res.set('Expires', '0');
    res.json({ user: req.user });
});

router.post('/forgot-password', asyncHandler(async (req, res) => {
    const { email } = req.body;
    if (!email) throw new ApiError(400, 'Email required');

    const [user] = await db.select().from(users).where(eq(users.email, email));
    if (!user || (!user.passwordHash && user.googleId)) {
        return res.json({ message: 'If an account with that email exists, we sent a reset link' });
    }

    const secret = JWT_SECRET + user.passwordHash;
    const token = jwt.sign({ id: user.id }, secret, { expiresIn: '1h' });

    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3001';
    const resetLink = `${frontendUrl}/reset-password?token=${token}`;

    if (!transporter) {
        throw new ApiError(500, 'Mail server not configured');
    }

    const info = await transporter.sendMail({
        from: '"Balkan Giveaways" <noreply@nagradneigre.balkan>',
        to: email,
        subject: 'Resetovanje lozinke',
        text: `Kliknite na sledeći link da resetujete lozinku: ${resetLink}`,
        html: `<p>Kliknite na sledeći link da resetujete lozinku:</p><p><a href="${resetLink}">${resetLink}</a></p>`,
    });

    req.log?.info({ resetLinkPreview: nodemailer.getTestMessageUrl(info) }, 'Password reset email sent');
    res.json({ message: 'If an account with that email exists, we sent a reset link' });
}));

router.post('/reset-password', asyncHandler(async (req, res) => {
    const { token, newPassword } = req.body;
    if (!token || !newPassword) throw new ApiError(400, 'Token and new password required');

    const decoded = jwt.decode(token) as { id: string } | null;
    if (!decoded || !decoded.id) throw new ApiError(400, 'Invalid token payload');

    const [user] = await db.select().from(users).where(eq(users.id, decoded.id));
    if (!user || !user.passwordHash) throw new ApiError(400, 'Invalid or expired token');

    const secret = JWT_SECRET + user.passwordHash;
    try {
        jwt.verify(token, secret);
    } catch (err) {
        throw new ApiError(400, 'Invalid or expired token');
    }

    const passwordHash = await bcrypt.hash(newPassword, 10);
    await db.update(users).set({ passwordHash }).where(eq(users.id, user.id));

    res.json({ message: 'Lozinka je uspešno promenjena' });
}));

export default router;
