import React from 'react';
import { UserRole, AuthUser } from '../../types';
import { Store, LogOut, LogIn } from 'lucide-react';

interface NavbarProps {
  currentUser: AuthUser;
  currentRole: UserRole;
  onSelectRole: (role: UserRole) => void;
  onLogout: () => void;
  onOpenLogin: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentUser,
  currentRole,
  onSelectRole,
  onLogout,
  onOpenLogin,
}) => {
  const canAccessMerchant = currentUser.role === 'merchant';

  const navLinkClass = (active: boolean) =>
    `relative inline-flex items-center gap-1.5 py-1 text-xs sm:text-sm whitespace-nowrap shrink-0 transition-colors cursor-pointer border-b-2 ${
      active
        ? 'border-slate-900 text-slate-900 font-semibold'
        : 'border-transparent text-slate-500 hover:text-slate-900 hover:border-slate-300 font-medium'
    }`;

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
      <div className="max-w-7xl mx-auto h-16 flex items-center justify-between gap-8 px-4 sm:px-6">
        {/* Zone 1: Single text element wordmark */}
        <a
          href="#"
          onClick={(e) => {
            e.preventDefault();
            onSelectRole('buyer');
          }}
          className="font-display text-xl font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
        >
          Bizbite
        </a>

        {/* Zone 2: Clean single-line navigation links */}
        <nav className="flex items-center gap-5 sm:gap-7 overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => onSelectRole('buyer')}
            className={navLinkClass(currentRole === 'buyer')}
          >
            Portal Pembeli
          </button>

          {canAccessMerchant && (
            <button
              type="button"
              onClick={() => onSelectRole('merchant')}
              className={navLinkClass(currentRole === 'merchant')}
            >
              <Store className="w-3.5 h-3.5" />
              <span>Pedagang</span>
            </button>
          )}
        </nav>

        {/* Zone 3: Primary action */}
        <div className="flex items-center gap-3 shrink-0">
          {currentUser.isGuest ? (
            <button
              type="button"
              onClick={onOpenLogin}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-2xs"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Masuk Akun</span>
            </button>
          ) : (
            <div className="flex items-center gap-3 shrink-0">
              <span className="hidden md:inline text-xs font-medium text-slate-700 max-w-[150px] truncate">
                {currentUser.fullName}
              </span>
              <button
                type="button"
                onClick={onLogout}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-rose-50 hover:text-rose-700 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                title="Keluar dari akun"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Keluar</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
