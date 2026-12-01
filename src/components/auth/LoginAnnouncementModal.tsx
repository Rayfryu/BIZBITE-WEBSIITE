import React from 'react';
import { Megaphone, LogIn, X, Star, Store, ArrowRight } from 'lucide-react';

interface LoginAnnouncementModalProps {
  isOpen: boolean;
  openStandsCount: number;
  readyProductsCount: number;
  onOpenLogin: () => void;
  onDismiss: () => void;
}

export const LoginAnnouncementModal: React.FC<LoginAnnouncementModalProps> = ({
  isOpen,
  openStandsCount,
  readyProductsCount,
  onOpenLogin,
  onDismiss,
}) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="login-announcement-title"
      onClick={onDismiss}
    >
      <div
        className="bg-white border border-slate-200 rounded-2xl shadow-2xl max-w-md w-full overflow-hidden my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Dark Gradient Header */}
        <div className="relative bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 text-white p-6 sm:p-7">
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Tutup pengumuman"
            className="absolute top-4 right-4 p-1.5 text-slate-300 hover:text-white hover:bg-white/10 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-2 text-xs font-medium text-amber-300 mb-2">
            <Megaphone className="w-3.5 h-3.5" />
            <span>Pengumuman Masuk Akun</span>
          </div>

          <h2 id="login-announcement-title" className="font-display text-2xl font-bold tracking-tight text-balance">
            Selamat Datang di Bizbite
          </h2>
          <p className="text-xs text-slate-300 mt-2 leading-relaxed">
            Saat ini tersedia{' '}
            <span className="font-semibold text-emerald-400 font-mono">{openStandsCount} stand buka</span>{' '}
            dan{' '}
            <span className="font-semibold text-white font-mono">{readyProductsCount} menu ready</span> di
            kantin sekolah.
          </p>
        </div>

        {/* Body Content */}
        <div className="p-6 sm:p-7 space-y-5">
          <div className="space-y-3 text-xs">
            <p className="text-slate-600 leading-relaxed">
              Masuk atau daftar akun terlebih dahulu untuk membuka fitur lengkap sesuai peran Anda:
            </p>

            <div className="divide-y divide-slate-100 border-y border-slate-100">
              <div className="flex items-start gap-3 py-3">
                <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                  <Star className="w-4 h-4" />
                </div>
                <div>
                  <div className="font-semibold text-slate-900">Pembeli · Siswa & Guru</div>
                  <div className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                    Beri rating bintang dan tulis komentar ulasan pada menu kantin.
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-3 py-3">
                <div className="w-8 h-8 rounded-lg bg-slate-100 text-slate-800 flex items-center justify-center shrink-0">
                  <Store className="w-4 h-4" />
                </div>
                <div>
                  <div className="font-semibold text-slate-900">Pedagang Stand</div>
                  <div className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                    Buat stand baru, kelola stok, kasir cepat (POS), dan ekspor laporan profit.
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
            <button
              type="button"
              onClick={onOpenLogin}
              className="flex-1 py-2.5 px-4 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-xl transition-colors cursor-pointer flex items-center justify-center gap-2 whitespace-nowrap shadow-xs"
            >
              <LogIn className="w-4 h-4" />
              <span>Masuk / Daftar Akun</span>
            </button>

            <button
              type="button"
              onClick={onDismiss}
              className="py-2.5 px-4 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer flex items-center justify-center gap-1.5 whitespace-nowrap"
            >
              <span>Lihat Katalog</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
