import express, { type Request, type Response, type NextFunction } from 'express';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export type RoleType = 'buyer' | 'merchant';

export interface StoredUser {
  id: string;
  username: string;
  fullName: string;
  role: RoleType;
  standId?: string;
  gradeOrTitle?: string;
  passwordHash: string;
  createdAt: string;
}

interface AuthStoreData {
  users: StoredUser[];
}

interface TokenPayload {
  sub: string;
  username: string;
  fullName: string;
  role: RoleType;
  standId?: string;
  gradeOrTitle?: string;
  iat: number;
  exp: number;
}

interface AuthenticatedRequest extends Request {
  user?: TokenPayload;
  token?: string;
}

interface DbUserRow {
  id: string;
  username: string;
  full_name: string;
  role: RoleType;
  stand_id: string | null;
  grade_or_title: string | null;
  password_hash: string;
  created_at: string;
}

// Ephemeral fallback secret in memory if SESSION_SECRET is not provided in env
const TOKEN_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const keyBuffer = Buffer.from(keyHex, 'hex');
  const derivedBuffer = crypto.scryptSync(password, salt, 64);
  if (keyBuffer.length !== derivedBuffer.length) return false;
  return crypto.timingSafeEqual(keyBuffer, derivedBuffer);
}

// Local fallback store (uses /tmp on read-only serverless runtimes like Vercel)
const DATA_DIR = process.env.VERCEL
  ? path.join('/tmp', '.bizbite-auth')
  : path.resolve(process.cwd(), '.bizbite-auth');
const AUTH_FILE = path.join(DATA_DIR, 'users.json');

function loadAuthStore(): AuthStoreData {
  try {
    if (fs.existsSync(AUTH_FILE)) {
      const raw = fs.readFileSync(AUTH_FILE, 'utf-8');
      const parsed = JSON.parse(raw) as AuthStoreData;
      return {
        users: Array.isArray(parsed.users) ? parsed.users : [],
      };
    }
  } catch (err) {
    console.error('Failed to read auth store:', err);
  }
  return { users: [] };
}

function saveAuthStore(data: AuthStoreData): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(AUTH_FILE, JSON.stringify(data, null, 2), 'utf-8');
  } catch (err) {
    console.error('Failed to write auth store:', err);
  }
}

const authStore = loadAuthStore();

// Optional Supabase server client (used when SUPABASE_URL + SUPABASE_SECRET_KEY / SUPABASE_SERVICE_ROLE_KEY are set)
function createServerSupabaseClient(): SupabaseClient | null {
  try {
    const url = (
      process.env.SUPABASE_URL ||
      process.env.VITE_SUPABASE_URL ||
      process.env.NEXT_PUBLIC_SUPABASE_URL ||
      ''
    ).trim();
    const key = (
      process.env.SUPABASE_SECRET_KEY ||
      process.env.SUPABASE_SERVICE_ROLE_KEY ||
      ''
    ).trim();
    if (!url || !key) return null;
    return createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  } catch (err) {
    console.error('Failed to initialize server Supabase client:', err);
    return null;
  }
}

const supabaseAdmin = createServerSupabaseClient();

function mapDbUser(row: DbUserRow): StoredUser {
  return {
    id: row.id,
    username: row.username,
    fullName: row.full_name,
    role: row.role,
    standId: row.stand_id ?? undefined,
    gradeOrTitle: row.grade_or_title ?? undefined,
    passwordHash: row.password_hash,
    createdAt: row.created_at,
  };
}

async function getUserStats(): Promise<{
  total: number;
  merchants: number;
  buyers: number;
}> {
  if (supabaseAdmin) {
    try {
      const { data, error } = await supabaseAdmin.from('app_users').select('role');
      if (!error && data) {
        return {
          total: data.length,
          merchants: data.filter((u) => u.role === 'merchant').length,
          buyers: data.filter((u) => u.role === 'buyer').length,
        };
      }
    } catch (err) {
      console.error('Supabase getUserStats fallback:', err);
    }
  }
  return {
    total: authStore.users.length,
    merchants: authStore.users.filter((u) => u.role === 'merchant').length,
    buyers: authStore.users.filter((u) => u.role === 'buyer').length,
  };
}

async function findUserByUsername(username: string): Promise<StoredUser | undefined> {
  if (supabaseAdmin) {
    try {
      const { data, error } = await supabaseAdmin
        .from('app_users')
        .select('*')
        .eq('username', username)
        .maybeSingle();
      if (!error) {
        return data ? mapDbUser(data as DbUserRow) : undefined;
      }
    } catch (err) {
      console.error('Supabase findUserByUsername fallback:', err);
    }
  }
  return authStore.users.find((u) => u.username === username);
}

async function findUserById(id: string): Promise<StoredUser | undefined> {
  if (supabaseAdmin) {
    try {
      const { data, error } = await supabaseAdmin
        .from('app_users')
        .select('*')
        .eq('id', id)
        .maybeSingle();
      if (!error) {
        return data ? mapDbUser(data as DbUserRow) : undefined;
      }
    } catch (err) {
      console.error('Supabase findUserById fallback:', err);
    }
  }
  return authStore.users.find((u) => u.id === id);
}

async function insertUser(user: StoredUser): Promise<void> {
  if (supabaseAdmin) {
    try {
      const { error } = await supabaseAdmin.from('app_users').insert({
        id: user.id,
        username: user.username,
        full_name: user.fullName,
        role: user.role,
        stand_id: user.standId ?? null,
        grade_or_title: user.gradeOrTitle ?? null,
        password_hash: user.passwordHash,
        created_at: user.createdAt,
      });
      if (!error) return;
    } catch (err) {
      console.error('Supabase insertUser fallback:', err);
    }
  }
  authStore.users.push(user);
  saveAuthStore(authStore);
}

async function updateUserStand(userId: string, standId: string): Promise<StoredUser | undefined> {
  if (supabaseAdmin) {
    try {
      const { data, error } = await supabaseAdmin
        .from('app_users')
        .update({ stand_id: standId })
        .eq('id', userId)
        .select('*')
        .maybeSingle();
      if (!error && data) {
        return mapDbUser(data as DbUserRow);
      }
    } catch (err) {
      console.error('Supabase updateUserStand fallback:', err);
    }
  }
  const storedUser = authStore.users.find((item) => item.id === userId);
  if (!storedUser) return undefined;
  storedUser.standId = standId;
  saveAuthStore(authStore);
  return storedUser;
}

const revokedTokens = new Set<string>();

function signToken(payload: Omit<TokenPayload, 'iat' | 'exp'>): string {
  const nowSec = Math.floor(Date.now() / 1000);
  const fullPayload: TokenPayload = {
    ...payload,
    iat: nowSec,
    exp: nowSec + 60 * 60 * 12,
  };
  const headerB64 = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const payloadB64 = Buffer.from(JSON.stringify(fullPayload)).toString('base64url');
  const signature = crypto
    .createHmac('sha256', TOKEN_SECRET)
    .update(`${headerB64}.${payloadB64}`)
    .digest('base64url');
  return `${headerB64}.${payloadB64}.${signature}`;
}

function verifyToken(token: string): TokenPayload | null {
  if (!token || revokedTokens.has(token)) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [headerB64, payloadB64, signature] = parts;

  const expectedSig = crypto
    .createHmac('sha256', TOKEN_SECRET)
    .update(`${headerB64}.${payloadB64}`)
    .digest('base64url');

  const sigBuf = Buffer.from(signature);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf-8')) as TokenPayload;
    if (parsed.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Sesi login diperlukan. Silakan masuk terlebih dahulu.' });
    return;
  }
  const token = authHeader.slice(7).trim();
  const payload = verifyToken(token);
  if (!payload) {
    res.status(401).json({ error: 'Token sesi tidak valid atau sudah kedaluwarsa.' });
    return;
  }
  req.user = payload;
  req.token = token;
  next();
}

function requireRoles(...roles: RoleType[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.user || !roles.includes(req.user.role)) {
      res.status(403).json({ error: 'Akses ditolak untuk peran akun Anda.' });
      return;
    }
    next();
  };
}

export function createAuthApp() {
  const app = express();
  app.set('trust proxy', 1);

  const jsonParser = express.json({ limit: '1mb' });
  app.use((req: Request, res: Response, next: NextFunction) => {
    if (typeof req.body === 'string') {
      try {
        req.body = req.body ? JSON.parse(req.body) : {};
      } catch {
        res.status(400).json({ error: 'Format JSON tidak valid.' });
        return;
      }
      next();
      return;
    }
    if (req.body !== undefined || req.readableEnded) {
      next();
      return;
    }
    jsonParser(req, res, next);
  });

  app.get('/api/auth/status', async (_req: Request, res: Response) => {
    try {
      const stats = await getUserStats();
      res.json({
        registeredUsersCount: stats.total,
        registeredMerchantsCount: stats.merchants,
        registeredBuyersCount: stats.buyers,
      });
    } catch (err) {
      console.error('Status route error:', err);
      res.status(500).json({ error: 'Gagal memeriksa status server autentikasi.' });
    }
  });

  app.post('/api/auth/register', async (req: Request, res: Response) => {
    try {
      const { username, password, fullName, role, standId, gradeOrTitle } = req.body || {};

      if (typeof username !== 'string' || username.trim().length < 3) {
        res.status(400).json({ error: 'Username / NIS minimal 3 karakter.' });
        return;
      }
      if (typeof password !== 'string' || password.length < 6) {
        res.status(400).json({ error: 'Password minimal 6 karakter.' });
        return;
      }
      if (typeof fullName !== 'string' || fullName.trim().length < 2) {
        res.status(400).json({ error: 'Nama lengkap wajib diisi.' });
        return;
      }

      const targetRole: RoleType = role === 'merchant' ? 'merchant' : 'buyer';
      const normalizedUsername = username.trim().toLowerCase();

      if (normalizedUsername === 'admin') {
        res.status(400).json({ error: 'Username tersebut dicadangkan untuk sistem.' });
        return;
      }

      const existingUser = await findUserByUsername(normalizedUsername);
      if (existingUser) {
        res.status(409).json({ error: 'Username / NIS sudah terdaftar. Silakan masuk.' });
        return;
      }

      const normalizedStandId =
        targetRole === 'merchant' && typeof standId === 'string' && standId.trim()
          ? standId.trim()
          : undefined;

      const newUser: StoredUser = {
        id: `usr-${crypto.randomUUID()}`,
        username: normalizedUsername,
        fullName: fullName.trim(),
        role: targetRole,
        standId: normalizedStandId,
        gradeOrTitle:
          typeof gradeOrTitle === 'string' && gradeOrTitle.trim()
            ? gradeOrTitle.trim()
            : targetRole === 'merchant'
            ? 'Pemilik Stand'
            : 'Siswa / Guru',
        passwordHash: hashPassword(password),
        createdAt: new Date().toISOString(),
      };

      await insertUser(newUser);

      const token = signToken({
        sub: newUser.id,
        username: newUser.username,
        fullName: newUser.fullName,
        role: newUser.role,
        standId: newUser.standId,
        gradeOrTitle: newUser.gradeOrTitle,
      });

      res.status(201).json({
        token,
        user: {
          id: newUser.id,
          username: newUser.username,
          fullName: newUser.fullName,
          role: newUser.role,
          standId: newUser.standId,
          gradeOrTitle: newUser.gradeOrTitle,
        },
      });
    } catch (err) {
      console.error('Register route error:', err);
      res.status(500).json({ error: 'Gagal mendaftarkan akun. Silakan coba lagi.' });
    }
  });

  app.post('/api/auth/login', async (req: Request, res: Response) => {
    try {
      const { username, password, role } = req.body || {};

      if (typeof password !== 'string' || !password) {
        res.status(400).json({ error: 'Password wajib diisi.' });
        return;
      }

      if (typeof username !== 'string' || !username.trim()) {
        res.status(400).json({ error: 'Username / NIS wajib diisi.' });
        return;
      }

      const normalizedUsername = username.trim().toLowerCase();
      const foundUser = await findUserByUsername(normalizedUsername);

      if (!foundUser || !verifyPassword(password, foundUser.passwordHash)) {
        res.status(401).json({ error: 'Username atau password salah.' });
        return;
      }

      if (role && (role === 'buyer' || role === 'merchant') && foundUser.role !== role) {
        res.status(403).json({
          error: `Akun ini terdaftar sebagai ${
            foundUser.role === 'merchant' ? 'Pedagang Stand' : 'Pembeli (Siswa/Guru)'
          }. Pilih tab peran yang sesuai.`,
        });
        return;
      }

      const token = signToken({
        sub: foundUser.id,
        username: foundUser.username,
        fullName: foundUser.fullName,
        role: foundUser.role,
        standId: foundUser.standId,
        gradeOrTitle: foundUser.gradeOrTitle,
      });

      res.json({
        token,
        user: {
          id: foundUser.id,
          username: foundUser.username,
          fullName: foundUser.fullName,
          role: foundUser.role,
          standId: foundUser.standId,
          gradeOrTitle: foundUser.gradeOrTitle,
        },
      });
    } catch (err) {
      console.error('Login route error:', err);
      res.status(500).json({ error: 'Terjadi kesalahan saat masuk. Silakan coba lagi.' });
    }
  });

  app.get('/api/auth/me', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    const u = req.user!;
    const latest = (await findUserById(u.sub)) || {
      id: u.sub,
      username: u.username,
      fullName: u.fullName,
      role: u.role,
      standId: u.standId,
      gradeOrTitle: u.gradeOrTitle,
    };
    res.json({
      user: {
        id: latest.id,
        username: latest.username,
        fullName: latest.fullName,
        role: latest.role,
        standId: latest.standId,
        gradeOrTitle: latest.gradeOrTitle,
      },
    });
  });

  app.patch(
    '/api/auth/me/stand',
    requireAuth,
    requireRoles('merchant'),
    async (req: AuthenticatedRequest, res: Response) => {
      const { standId } = req.body || {};
      if (typeof standId !== 'string' || standId.trim().length < 3 || standId.trim().length > 64) {
        res.status(400).json({ error: 'ID stand tidak valid.' });
        return;
      }

      const cleanStandId = standId.trim();
      const u = req.user!;

      if (u.role === 'merchant') {
        const updatedUser = await updateUserStand(u.sub, cleanStandId);
        if (!updatedUser) {
          res.status(404).json({ error: 'Akun pedagang tidak ditemukan.' });
          return;
        }

        const newToken = signToken({
          sub: updatedUser.id,
          username: updatedUser.username,
          fullName: updatedUser.fullName,
          role: updatedUser.role,
          standId: updatedUser.standId,
          gradeOrTitle: updatedUser.gradeOrTitle,
        });

        if (req.token) {
          revokedTokens.add(req.token);
        }

        res.json({
          token: newToken,
          user: {
            id: updatedUser.id,
            username: updatedUser.username,
            fullName: updatedUser.fullName,
            role: updatedUser.role,
            standId: updatedUser.standId,
            gradeOrTitle: updatedUser.gradeOrTitle,
          },
        });
        return;
      }

      res.json({
        user: {
          id: u.sub,
          username: u.username,
          fullName: u.fullName,
          role: u.role,
          standId: cleanStandId,
          gradeOrTitle: u.gradeOrTitle,
        },
      });
    }
  );

  app.post('/api/auth/logout', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    if (req.token) {
      revokedTokens.add(req.token);
    }
    res.json({ message: 'Berhasil keluar dari sesi.' });
  });

  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'Endpoint API autentikasi tidak ditemukan.' });
  });

  app.use((err: unknown, req: Request, res: Response, next: NextFunction) => {
    if (req.path.startsWith('/api')) {
      console.error('API Error:', err);
      res.status(400).json({ error: 'Permintaan tidak valid atau terjadi kesalahan pada server.' });
      return;
    }
    next(err);
  });

  return app;
}

const app = createAuthApp();
export default app;
