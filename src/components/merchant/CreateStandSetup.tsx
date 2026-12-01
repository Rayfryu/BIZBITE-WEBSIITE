import React, { useState } from 'react';
import { AuthUser, StandProfile } from '../../types';
import { Store, Clock, MapPin, Phone, Sparkles, AlertCircle, CheckCircle2 } from 'lucide-react';

interface CreateStandSetupProps {
  currentUser: AuthUser;
  onCreateStand: (stand: StandProfile) => Promise<void>;
}

const DEFAULT_STAND_IMAGE = '/src/assets/images/canteen_stall_food_1793782634627.jpg';

const sanitizeImageUrl = (rawUrl: string): string => {
  const trimmed = rawUrl.trim();
  if (!trimmed) return DEFAULT_STAND_IMAGE;
  if (trimmed.startsWith('/')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return trimmed;
    }
  } catch {
    // Fallback to safe default image
  }
  return DEFAULT_STAND_IMAGE;
};

export const CreateStandSetup: React.FC<CreateStandSetupProps> = ({
  currentUser,
  onCreateStand,
}) => {
  const [name, setName] = useState('');
  const [tagline, setTagline] = useState('');
  const [category, setCategory] = useState<StandProfile['category']>('Makanan & Minuman');
  const [location, setLocation] = useState('');
  const [ownerName, setOwnerName] = useState(currentUser.fullName || '');
  const [phone, setPhone] = useState('');
  const [openTime, setOpenTime] = useState('07:00');
  const [closeTime, setCloseTime] = useState('15:30');
  const [imageUrl, setImageUrl] = useState(DEFAULT_STAND_IMAGE);
  const [description, setDescription] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (name.trim().length < 3) {
      setErrorMsg('Nama stand minimal 3 karakter.');
      return;
    }
    if (location.trim().length < 3) {
      setErrorMsg('Lokasi fisik stand di kantin wajib diisi.');
      return;
    }

    setIsSubmitting(true);
    try {
      const newStand: StandProfile = {
        id: `stand-${Date.now()}`,
        name: name.trim(),
        tagline: tagline.trim() || 'Sajian segar & siap dinikmati di kantin sekolah',
        category,
        ownerName: ownerName.trim() || currentUser.fullName,
        phone: phone.trim() || '-',
        location: location.trim(),
        imageUrl: sanitizeImageUrl(imageUrl),
        openTime,
        closeTime,
        isManualOpen: true,
        rating: 5.0,
        totalReviews: 0,
        description:
          description.trim() ||
          `${name.trim()} dikelola oleh ${ownerName.trim() || currentUser.fullName} untuk melayani siswa dan guru.`,
      };

      await onCreateStand(newStand);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal membuat stand. Silakan coba lagi.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto py-2 pb-16 space-y-6">
      {/* Header Banner */}
      <div className="bg-gradient-to-br from-slate-900 via-slate-900 to-slate-800 text-white rounded-2xl p-6 sm:p-8 border border-slate-800 shadow-sm">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center shrink-0">
            <Store className="w-6 h-6 text-amber-300" />
          </div>
          <div className="space-y-1.5">
            <div className="text-xs font-medium text-amber-300">
              Langkah Awal Pedagang Baru · @{currentUser.username}
            </div>
            <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight">
              Buat Stand Kantin Baru Anda
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Selamat datang, <span className="font-semibold text-white">{currentUser.fullName}</span>!
              Lengkapi profil stand di bawah ini untuk membuka dashboard kasir (POS), menambahkan
              menu, dan menampilkan stand Anda di katalog siswa.
            </p>
          </div>
        </div>
      </div>

      {/* Form Card */}
      <form
        onSubmit={handleSubmit}
        className="bg-white border border-slate-200/90 rounded-2xl p-6 sm:p-8 shadow-2xs space-y-5 text-xs"
      >
        {errorMsg && (
          <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="font-semibold text-slate-700 block mb-1.5">
              Nama Stand / Toko <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              placeholder="Contoh: Warung Bakso Pak Joko"
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:border-slate-400 focus:ring-2 focus:ring-slate-900/10 focus:outline-hidden transition-all"
            />
          </div>

          <div>
            <label className="font-semibold text-slate-700 block mb-1.5">
              Kategori Stand <span className="text-rose-500">*</span>
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as StandProfile['category'])}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 font-medium focus:bg-white focus:border-slate-400 focus:ring-2 focus:ring-slate-900/10 focus:outline-hidden cursor-pointer transition-all"
            >
              <option value="Makanan & Minuman">Makanan & Minuman</option>
              <option value="Minuman & Snack">Minuman & Snack</option>
              <option value="Bisnis Center & ATK">Bisnis Center & ATK</option>
              <option value="Kantin Sehat">Kantin Sehat</option>
            </select>
          </div>

          <div>
            <label className="font-semibold text-slate-700 block mb-1.5">
              Slogan / Tagline Stand
            </label>
            <div className="relative">
              <Sparkles className="w-3.5 h-3.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={tagline}
                onChange={(e) => setTagline(e.target.value)}
                placeholder="Contoh: Bakso Urat Hangat & Mie Ayam Spesial"
                className="w-full pl-9 pr-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:border-slate-400 focus:ring-2 focus:ring-slate-900/10 focus:outline-hidden transition-all"
              />
            </div>
          </div>

          <div>
            <label className="font-semibold text-slate-700 block mb-1.5">
              Lokasi di Area Kantin Sekolah <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <MapPin className="w-3.5 h-3.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                required
                placeholder="Contoh: Kantin Barat Stand #05"
                className="w-full pl-9 pr-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:border-slate-400 focus:ring-2 focus:ring-slate-900/10 focus:outline-hidden transition-all"
              />
            </div>
          </div>

          <div>
            <label className="font-semibold text-slate-700 block mb-1.5">
              Nama Pemilik / Pengelola
            </label>
            <input
              type="text"
              value={ownerName}
              onChange={(e) => setOwnerName(e.target.value)}
              required
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:border-slate-400 focus:ring-2 focus:ring-slate-900/10 focus:outline-hidden transition-all"
            />
          </div>

          <div>
            <label className="font-semibold text-slate-700 block mb-1.5">
              No. WhatsApp / Telepon
            </label>
            <div className="relative">
              <Phone className="w-3.5 h-3.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Contoh: 0812-3456-7890"
                className="w-full pl-9 pr-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:border-slate-400 focus:ring-2 focus:ring-slate-900/10 focus:outline-hidden transition-all"
              />
            </div>
          </div>
        </div>

        {/* Jam Operasional */}
        <div className="p-4 bg-slate-50/80 border border-slate-200/80 rounded-xl space-y-3">
          <div className="font-semibold text-slate-900 flex items-center gap-1.5">
            <Clock className="w-4 h-4 text-slate-700" />
            <span>Jam Operasional Stand (WIB)</span>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] text-slate-600 block mb-1">Jam Buka</label>
              <input
                type="time"
                value={openTime}
                onChange={(e) => setOpenTime(e.target.value)}
                required
                className="w-full p-2.5 bg-white border border-slate-200 rounded-xl text-slate-900 font-mono tabular-nums font-semibold focus:border-slate-400 focus:ring-2 focus:ring-slate-900/10 focus:outline-hidden"
              />
            </div>
            <div>
              <label className="text-[11px] text-slate-600 block mb-1">Jam Tutup</label>
              <input
                type="time"
                value={closeTime}
                onChange={(e) => setCloseTime(e.target.value)}
                required
                className="w-full p-2.5 bg-white border border-slate-200 rounded-xl text-slate-900 font-mono tabular-nums font-semibold focus:border-slate-400 focus:ring-2 focus:ring-slate-900/10 focus:outline-hidden"
              />
            </div>
          </div>
        </div>

        {/* Foto Stand */}
        <div className="space-y-2">
          <label className="font-semibold text-slate-700 block">Foto Stand Kantin</label>
          <div className="flex flex-col sm:flex-row sm:items-center gap-4">
            <img
              src={sanitizeImageUrl(imageUrl)}
              alt="Preview Stand Baru"
              onError={(e) => {
                e.currentTarget.src = DEFAULT_STAND_IMAGE;
              }}
              className="w-20 h-20 rounded-xl object-cover bg-slate-100 border border-slate-200 shrink-0"
            />
            <div className="flex-1 space-y-2">
              <input
                type="text"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="URL Foto Stand atau pilih preset di bawah..."
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:bg-white focus:border-slate-400 focus:ring-2 focus:ring-slate-900/10 focus:outline-hidden transition-all"
              />
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setImageUrl('/src/assets/images/canteen_stall_food_1793782634627.jpg')}
                  className="text-[11px] font-medium text-slate-700 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
                >
                  Stand Makanan
                </button>
                <button
                  type="button"
                  onClick={() => setImageUrl('/src/assets/images/drink_ice_tea_boba_1793782634393.jpg')}
                  className="text-[11px] font-medium text-slate-700 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
                >
                  Stand Minuman
                </button>
                <button
                  type="button"
                  onClick={() => setImageUrl('/src/assets/images/bizcenter_stationery_1793782634542.jpg')}
                  className="text-[11px] font-medium text-slate-700 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
                >
                  Bisnis Center & ATK
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Deskripsi */}
        <div>
          <label className="font-semibold text-slate-700 block mb-1.5">Deskripsi Singkat Stand</label>
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Ceritakan menu andalan atau layanan stand Anda untuk siswa & guru..."
            className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 resize-none focus:bg-white focus:border-slate-400 focus:ring-2 focus:ring-slate-900/10 focus:outline-hidden transition-all"
          />
        </div>

        <div className="pt-2 flex items-center justify-end">
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full sm:w-auto px-6 py-3 text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 disabled:bg-slate-400 rounded-xl transition-colors cursor-pointer flex items-center justify-center gap-2 shadow-2xs"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>
              {isSubmitting ? 'Menyimpan Stand Baru...' : 'Buat Stand & Masuk Dashboard Kasir'}
            </span>
          </button>
        </div>
      </form>
    </div>
  );
};
