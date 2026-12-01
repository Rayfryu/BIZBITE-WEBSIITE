import React, { useState, useEffect } from 'react';
import { AuthUser, UserRole } from '../../types';
import {
  Lock,
  User,
  Store,
  Eye,
  EyeOff,
  ArrowRight,
  AlertCircle,
  UserPlus,
} from 'lucide-react';

interface LoginPortalProps {
  onAuthenticated: (user: AuthUser, token: string) => void;
  onContinueAsGuest: () => void;
}

interface AuthStatusResponse {
  registeredUsersCount: number;
  registeredMerchantsCount?: number;
  registeredBuyersCount?: number;
}

export const LoginPortal: React.FC<LoginPortalProps> = ({
  onAuthenticated,
  onContinueAsGuest,
}) => {
  const [selectedRole, setSelectedRole] = useState<UserRole>('buyer');
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');

  // Form fields
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [gradeOrTitle, setGradeOrTitle] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Server auth status
  const [authStatus, setAuthStatus] = useState<AuthStatusResponse | null>(null);
  const [isLoadingStatus, setIsLoadingStatus] = useState(true);
  const [serverReachable, setServerReachable] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const parseJsonSafe = async <T,>(res: Response): Promise<T | null> => {
    try {
      const rawText = await res.text();
      if (!rawText) return null;
      return JSON.parse(rawText) as T;
    } catch {
      return null;
    }
  };

  const fetchStatus = async () => {
    setIsLoadingStatus(true);
    try {
      const res = await fetch('/api/auth/status', {
        headers: { Accept: 'application/json' },
      });
      const data = await parseJsonSafe<AuthStatusResponse & { error?: string }>(res);
      if (res.ok && data) {
        setAuthStatus(data);
        setServerReachable(true);
      } else {
        setServerReachable(false);
      }
    } catch {
      setServerReachable(false);
    } finally {
      setIsLoadingStatus(false);
    }
  };

  useEffect(() => {
    fetchStatus();
  }, []);

  const handleRoleSwitch = (role: UserRole) => {
    setSelectedRole(role);
    setErrorMessage(null);
    setPassword('');
    setConfirmPassword('');
    if (role === 'merchant' && authStatus && (authStatus.registeredMerchantsCount ?? 0) === 0) {
      setAuthMode('register');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (authMode === 'register') {
      if (password.length < 6) {
        setErrorMessage('Password minimal 6 karakter.');
        return;
      }
      if (password !== confirmPassword) {
        setErrorMessage('Konfirmasi password tidak cocok.');
        return;
      }

      setIsSubmitting(true);
      try {
        const res = await fetch('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({
            username: username.trim(),
            password,
            fullName: fullName.trim(),
            role: selectedRole,
            gradeOrTitle: gradeOrTitle.trim() || undefined,
          }),
        });
        const data = await parseJsonSafe<{ user?: AuthUser; token?: string; error?: string }>(res);
        if (!res.ok || !data?.user || !data?.token) {
          setErrorMessage(
            data?.error || `Pendaftaran gagal (HTTP ${res.status}). Pastikan server aktif.`
          );
          return;
        }
        onAuthenticated(data.user, data.token);
      } catch {
        setServerReachable(false);
        setErrorMessage('Tidak dapat terhubung ke server autentikasi. Periksa koneksi lalu coba lagi.');
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    // Standard Login
    setIsSubmitting(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          username: username.trim(),
          password,
          role: selectedRole,
        }),
      });
      const data = await parseJsonSafe<{ user?: AuthUser; token?: string; error?: string }>(res);
      if (!res.ok || !data?.user || !data?.token) {
        setErrorMessage(
          data?.error || `Gagal masuk (HTTP ${res.status}). Periksa kembali data Anda.`
        );
        return;
      }
      onAuthenticated(data.user, data.token);
    } catch {
      setServerReachable(false);
      setErrorMessage('Tidak dapat terhubung ke server autentikasi. Periksa koneksi lalu coba lagi.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const roleOptions: {
    id: UserRole;
    label: string;
    shortDesc: string;
    icon: React.ReactNode;
  }[] = [
    {
      id: 'buyer',
      label: 'Pembeli',
      shortDesc: 'Siswa & Guru',
      icon: <User className="w-4 h-4" />,
    },
    {
      id: 'merchant',
      label: 'Pedagang',
      shortDesc: 'Kasir & Stand',
      icon: <Store className="w-4 h-4" />,
    },
  ];

  return (
    <div className="min-h-screen bg-[#FAFAFA] flex flex-col justify-center py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl w-full mx-auto bg-white border border-slate-200/90 rounded-2xl overflow-hidden shadow-sm grid grid-cols-1 lg:grid-cols-12 items-stretch">
        {/* Left Editorial / Visual Showcase Column */}
        <div className="lg:col-span-5 relative bg-slate-900 text-white flex flex-col justify-between p-8 min-h-[280px] lg:min-h-[560px]">
          <img
            src="/src/assets/images/canteen_stall_food_1793782634627.jpg"
            alt="Suasana Kantin Sekolah Bizbite"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover opacity-40"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-900/80 to-slate-900/55" />

          <div className="relative z-10 space-y-1.5">
            <div className="font-display text-2xl font-bold tracking-tight text-white">Bizbite</div>
            <p className="text-xs text-slate-300 font-medium">
              Portal Kantin &amp; Bisnis Center Sekolah
            </p>
          </div>

          <div className="relative z-10 space-y-5 mt-8">
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight leading-snug text-balance">
              Satu pintu untuk kasir cepat, stok real-time, dan rekap kantin.
            </h1>

            <div className="space-y-3.5 pt-4 border-t border-white/15 text-xs text-slate-200">
              <div className="space-y-0.5">
                <div className="font-semibold text-white">Pembeli · Komentar &amp; Rating Kantin</div>
                <p className="text-slate-300 leading-relaxed">
                  Masuk sebagai Siswa atau Guru untuk memberi rating bintang dan komentar ulasan menu
                  di stand kantin.
                </p>
              </div>
              <div className="space-y-0.5">
                <div className="font-semibold text-white">Pedagang · Kasir &amp; Laporan</div>
                <p className="text-slate-300 leading-relaxed">
                  Kasir instan pemotong stok otomatis, kelola produk, status buka/tutup stand, dan
                  ekspor laba Excel.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Auth Form Column */}
        <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-between space-y-6">
          <div className="space-y-6">
            {/* Header & Role Selector */}
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
                    {authMode === 'register' ? 'Daftar Akun Bizbite' : 'Masuk ke Portal Bizbite'}
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    Pilih peran akun Anda untuk melanjutkan ke halaman kerja yang sesuai.
                  </p>
                </div>
              </div>

              {/* Role Segmented Selection */}
              <div className="grid grid-cols-2 gap-3 pt-1">
                {roleOptions.map((item) => {
                  const isActive = selectedRole === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleRoleSwitch(item.id)}
                      className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-3 ${
                        isActive
                          ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                          : 'bg-slate-50/80 text-slate-700 border-slate-200 hover:bg-slate-100 hover:border-slate-300'
                      }`}
                    >
                      <div
                        className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                          isActive ? 'bg-white/15 text-white' : 'bg-white border border-slate-200 text-slate-700'
                        }`}
                      >
                        {item.icon}
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-semibold leading-tight whitespace-nowrap truncate">
                          {item.label}
                        </div>
                        <div
                          className={`text-[11px] leading-tight truncate mt-0.5 ${
                            isActive ? 'text-slate-300' : 'text-slate-500'
                          }`}
                        >
                          {item.shortDesc}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Mode Switch (Login / Register) */}
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl">
              <button
                type="button"
                onClick={() => {
                  setAuthMode('login');
                  setErrorMessage(null);
                }}
                className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                  authMode === 'login'
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Masuk Akun
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthMode('register');
                  setErrorMessage(null);
                }}
                className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap flex items-center justify-center gap-1.5 ${
                  authMode === 'register'
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Daftar Akun Baru</span>
              </button>
            </div>

            {/* Helpful First-Run Merchant Notice */}
            {selectedRole === 'merchant' &&
              !isLoadingStatus &&
              (authStatus?.registeredMerchantsCount ?? 0) === 0 && (
                <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 flex items-start gap-2.5">
                  <Store className="w-4 h-4 text-slate-700 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <div className="font-semibold">Buat Akun Pedagang Baru</div>
                    <p className="text-[11px] text-slate-600 leading-relaxed">
                      Belum ada akun pedagang terdaftar. Tentukan username (misal:{' '}
                      <code className="font-mono font-semibold text-slate-900">dapur_busiti</code>)
                      dan password pilihan Anda, lalu buat profil stand kantin baru langsung di
                      dashboard pedagang.
                    </p>
                  </div>
                </div>
              )}

            {/* Server Reachability Alert */}
            {!serverReachable && !isLoadingStatus && (
              <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>Server autentikasi belum merespons. Klik coba lagi untuk menyambung ulang.</span>
                </div>
                <button
                  type="button"
                  onClick={fetchStatus}
                  className="px-3 py-1.5 bg-amber-900 text-white rounded-lg text-[11px] font-semibold hover:bg-amber-800 transition-colors cursor-pointer shrink-0 whitespace-nowrap"
                >
                  Coba Lagi
                </button>
              </div>
            )}

            {/* Error Alert */}
            {errorMessage && (
              <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            {/* Main Form */}
            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
              {/* Full Name for Register */}
              {authMode === 'register' && (
                <div>
                  <label className="font-semibold text-slate-700 block mb-1.5">
                    {selectedRole === 'merchant'
                      ? 'Nama Pemilik / Kasir Stand'
                      : 'Nama Lengkap Siswa / Guru'}
                  </label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    required
                    placeholder={
                      selectedRole === 'merchant'
                        ? 'Contoh: Ibu Siti Rahmawati'
                        : 'Contoh: Ahmad Faiz'
                    }
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:border-slate-400 focus:ring-2 focus:ring-slate-900/10 focus:outline-hidden transition-all"
                  />
                </div>
              )}

              {/* Kelas / Jabatan when Registering as Buyer */}
              {authMode === 'register' && selectedRole === 'buyer' && (
                <div>
                  <label className="font-semibold text-slate-700 block mb-1.5">
                    Kelas atau Jabatan
                  </label>
                  <input
                    type="text"
                    value={gradeOrTitle}
                    onChange={(e) => setGradeOrTitle(e.target.value)}
                    placeholder="Contoh: XII RPL 1 atau Guru Matematika"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:border-slate-400 focus:ring-2 focus:ring-slate-900/10 focus:outline-hidden transition-all"
                  />
                </div>
              )}

              {/* Username / NIS Input */}
              <div>
                <label className="font-semibold text-slate-700 block mb-1.5">
                  {selectedRole === 'merchant'
                    ? 'Username Pedagang'
                    : 'Username / NIS / Email Sekolah'}
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    required
                    placeholder={
                      selectedRole === 'merchant'
                        ? 'Contoh: dapur_busiti'
                        : 'Contoh: 20261045 atau ahmad.faiz'
                    }
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:border-slate-400 focus:ring-2 focus:ring-slate-900/10 focus:outline-hidden transition-all"
                  />
                </div>
              </div>

              {/* Password Input */}
              <div>
                <label className="font-semibold text-slate-700 block mb-1.5">Password</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    placeholder="Masukkan password Anda..."
                    className="w-full pl-10 pr-10 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:border-slate-400 focus:ring-2 focus:ring-slate-900/10 focus:outline-hidden transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                    aria-label="Tampilkan atau sembunyikan password"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Confirm Password for Register */}
              {authMode === 'register' && (
                <div>
                  <label className="font-semibold text-slate-700 block mb-1.5">
                    Konfirmasi Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      required
                      placeholder="Ulangi password..."
                      className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:border-slate-400 focus:ring-2 focus:ring-slate-900/10 focus:outline-hidden transition-all"
                    />
                  </div>
                </div>
              )}

              {/* Submit Button */}
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3 px-4 text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 disabled:bg-slate-400 rounded-xl transition-colors cursor-pointer flex items-center justify-center gap-2 shadow-2xs"
              >
                {authMode === 'register' ? (
                  <>
                    <UserPlus className="w-4 h-4" />
                    <span>{isSubmitting ? 'Mendaftarkan...' : 'Daftar & Masuk Sekarang'}</span>
                  </>
                ) : (
                  <>
                    <span>{isSubmitting ? 'Memverifikasi...' : 'Masuk Portal'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          </div>

          {/* Footer Quick Return to Catalog */}
          <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
            <span className="text-slate-500">
              Sekadar cek stok makanan &amp; jam buka kantin?
            </span>
            <button
              type="button"
              onClick={onContinueAsGuest}
              className="px-4 py-2 font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              ← Kembali ke Katalog Produk
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
