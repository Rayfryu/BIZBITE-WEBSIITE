import 'dotenv/config';
import express, { type Request, type Response, type NextFunction } from 'express';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.set('trust proxy', 1);
const isProduction = process.env.NODE_ENV === 'production';
const PORT = isProduction ? Number(process.env.PORT) || 3000 : 3000;

// Ephemeral fallback secret in memory if SESSION_SECRET is not provided in env
const TOKEN_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

app.use(express.json({ limit: '1mb' }));

// ==================== PASSWORD HASHING & TOKEN UTILITIES ====================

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

type RoleType = 'buyer' | 'merchant';

interface StoredUser {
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

// Server-side persistent store for hashed credentials (no plaintext passwords ever stored)
const DATA_DIR = path.resolve(__dirname, '.bizbite-auth');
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

let authStore = loadAuthStore();

// Optional Supabase server client (used when SUPABASE_URL + SUPABASE_SECRET_KEY / SUPABASE_SERVICE_ROLE_KEY are set)
const serverSupabaseUrl = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim();
const serverSupabaseKey = (
  process.env.SUPABASE_SECRET_KEY ||
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  ''
).trim();

const supabaseAdmin: SupabaseClient | null =
  serverSupabaseUrl && serverSupabaseKey
    ? createClient(serverSupabaseUrl, serverSupabaseKey, {
        auth: { persistSession: false, autoRefreshToken: false },
      })
    : null;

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
    const { data, error } = await supabaseAdmin.from('app_users').select('role');
    if (!error && data) {
      return {
        total: data.length,
        merchants: data.filter((u) => u.role === 'merchant').length,
        buyers: data.filter((u) => u.role === 'buyer').length,
      };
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
    const { data, error } = await supabaseAdmin
      .from('app_users')
      .select('*')
      .eq('username', username)
      .maybeSingle();
    if (!error) {
      return data ? mapDbUser(data as DbUserRow) : undefined;
    }
  }
  return authStore.users.find((u) => u.username === username);
}

async function findUserById(id: string): Promise<StoredUser | undefined> {
  if (supabaseAdmin) {
    const { data, error } = await supabaseAdmin
      .from('app_users')
      .select('*')
      .eq('id', id)
      .maybeSingle();
    if (!error) {
      return data ? mapDbUser(data as DbUserRow) : undefined;
    }
  }
  return authStore.users.find((u) => u.id === id);
}

async function insertUser(user: StoredUser): Promise<void> {
  if (supabaseAdmin) {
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
  }
  authStore.users.push(user);
  saveAuthStore(authStore);
}

async function updateUserStand(userId: string, standId: string): Promise<StoredUser | undefined> {
  if (supabaseAdmin) {
    const { data, error } = await supabaseAdmin
      .from('app_users')
      .update({ stand_id: standId })
      .eq('id', userId)
      .select('*')
      .maybeSingle();
    if (!error && data) {
      return mapDbUser(data as DbUserRow);
    }
  }
  const storedUser = authStore.users.find((item) => item.id === userId);
  if (!storedUser) return undefined;
  storedUser.standId = standId;
  saveAuthStore(authStore);
  return storedUser;
}

// Active revoked tokens blacklist (for explicit logout before expiry)
const revokedTokens = new Set<string>();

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

function signToken(payload: Omit<TokenPayload, 'iat' | 'exp'>): string {
  const nowSec = Math.floor(Date.now() / 1000);
  const fullPayload: TokenPayload = {
    ...payload,
    iat: nowSec,
    exp: nowSec + 60 * 60 * 12, // 12 hours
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

interface AuthenticatedRequest extends Request {
  user?: TokenPayload;
  token?: string;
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

// ==================== AUTH API ROUTES ====================

// Check auth registration stats
app.get('/api/auth/status', async (_req: Request, res: Response) => {
  const stats = await getUserStats();
  res.json({
    registeredUsersCount: stats.total,
    registeredMerchantsCount: stats.merchants,
    registeredBuyersCount: stats.buyers,
  });
});

// Register new Buyer (Siswa/Guru) or Merchant (Pedagang Stand)
app.post('/api/auth/register', async (req: Request, res: Response) => {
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
});

// Login endpoint for buyer and merchant roles
app.post('/api/auth/login', async (req: Request, res: Response) => {
  const { username, password, role } = req.body || {};

  if (typeof password !== 'string' || !password) {
    res.status(400).json({ error: 'Password wajib diisi.' });
    return;
  }

  // Buyer or Merchant login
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
});

// Verify current token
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

// Link a newly created stand to the currently authenticated merchant account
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

// Revoke current session token on logout
app.post('/api/auth/logout', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  if (req.token) {
    revokedTokens.add(req.token);
  }
  res.json({ message: 'Berhasil keluar dari sesi.' });
});

// Ensure unmatched /api/* routes return JSON 404 instead of SPA HTML
app.use('/api', (_req: Request, res: Response) => {
  res.status(404).json({ error: 'Endpoint API autentikasi tidak ditemukan.' });
});

// Ensure Express errors on API routes return JSON
app.use((err: unknown, req: Request, res: Response, next: NextFunction) => {
  if (req.path.startsWith('/api')) {
    console.error('API Error:', err);
    res.status(400).json({ error: 'Permintaan tidak valid atau terjadi kesalahan pada server.' });
    return;
  }
  next(err);
});

// ==================== VITE / STATIC SERVING ====================

async function startServer() {
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Bizbite server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
