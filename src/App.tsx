import React, { useState, useEffect } from 'react';
import {
  UserRole,
  AuthUser,
  StandProfile,
  ProductItem,
  Transaction,
  ProductReview,
  SchoolAnnouncement,
} from './types';
import { AppStorage } from './services/storage';
import { SupabaseSync } from './services/supabaseSync';
import { profanityFilter } from './services/profanityFilter';
import { LoginPortal } from './components/auth/LoginPortal';
import { LoginAnnouncementModal } from './components/auth/LoginAnnouncementModal';
import { Navbar } from './components/layout/Navbar';
import { BuyerPortal } from './components/buyer/BuyerPortal';
import { MerchantDashboard } from './components/merchant/MerchantDashboard';
import { CreateStandSetup } from './components/merchant/CreateStandSetup';
import { ReceiptModal } from './components/common/ReceiptModal';

export default function App() {
  // App state backed by AppStorage (+ Supabase when env is configured)
  const [stands, setStands] = useState<StandProfile[]>(() => AppStorage.getStands());
  const [products, setProducts] = useState<ProductItem[]>(() => AppStorage.getProducts());
  const [transactions, setTransactions] = useState<Transaction[]>(() => AppStorage.getTransactions());
  const [reviews, setReviews] = useState<ProductReview[]>(() => AppStorage.getReviews());
  const [announcements, setAnnouncements] = useState<SchoolAnnouncement[]>(() =>
    AppStorage.getAnnouncements()
  );
  const [activeStandId, setActiveStandId] = useState<string>(() => AppStorage.getActiveStandId());

  // Authentication session held strictly in React state memory (never stored in localStorage)
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<AuthUser>({
    id: 'guest-buyer',
    username: 'tamu',
    fullName: 'Tamu Siswa',
    role: 'buyer',
    isGuest: true,
  });
  const [showLoginPortal, setShowLoginPortal] = useState<boolean>(false);
  const [showLoginAnnouncement, setShowLoginAnnouncement] = useState<boolean>(true);

  // Current view role
  const [currentRole, setCurrentRole] = useState<UserRole>('buyer');

  // Real-time school clock simulation (Indonesia Western Time WIB)
  const [currentTime, setCurrentTime] = useState<Date>(new Date('2026-11-04T09:45:00'));

  // Receipt Modal State
  const [activeReceipt, setActiveReceipt] = useState<Transaction | null>(null);
  const [isReceiptOpen, setIsReceiptOpen] = useState(false);

  // Keep simulated time updated
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime((prev) => new Date(prev.getTime() + 1000));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Hydrate catalog & POS records from Supabase when VITE_SUPABASE_URL + key are set
  useEffect(() => {
    let active = true;
    SupabaseSync.hydrateAll().then((remote) => {
      if (!active || !remote) return;
      if (remote.stands) {
        AppStorage.setStands(remote.stands);
        setStands(remote.stands);
      }
      if (remote.products) {
        AppStorage.setProducts(remote.products);
        setProducts(remote.products);
      }
      if (remote.transactions) {
        AppStorage.setTransactions(remote.transactions);
        setTransactions(remote.transactions);
      }
      if (remote.reviews) {
        AppStorage.setReviews(remote.reviews);
        setReviews(remote.reviews);
      }
      if (remote.announcements) {
        AppStorage.setAnnouncements(remote.announcements);
        setAnnouncements(remote.announcements);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const currentTimeString = currentTime.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

  // Active stand object (merchants see their own stand when linked)
  const merchantStand =
    currentUser.role === 'merchant' && currentUser.standId
      ? stands.find((s) => s.id === currentUser.standId)
      : undefined;
  const currentStand = merchantStand || stands.find((s) => s.id === activeStandId) || stands[0];
  const merchantNeedsStandSetup = currentUser.role === 'merchant' && !merchantStand;

  // ==================== AUTH HANDLERS ====================

  const handleAuthenticated = (user: AuthUser, token: string) => {
    setAuthToken(token);
    setCurrentUser(user);
    setCurrentRole(user.role);
    setShowLoginPortal(false);
    setShowLoginAnnouncement(false);
    if (user.role === 'merchant' && user.standId) {
      setActiveStandId(user.standId);
      AppStorage.setActiveStandId(user.standId);
    }
  };

  const handleCreateMerchantStand = async (newStand: StandProfile) => {
    if (authToken) {
      const res = await fetch('/api/auth/me/stand', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ standId: newStand.id }),
      });

      const rawText = await res.text();
      let data: { user?: AuthUser; token?: string; error?: string } | null = null;
      try {
        data = rawText ? (JSON.parse(rawText) as { user?: AuthUser; token?: string; error?: string }) : null;
      } catch {
        data = null;
      }

      if (!res.ok) {
        throw new Error(data?.error || `Gagal menyimpan stand ke akun (HTTP ${res.status}).`);
      }

      if (data?.token) {
        setAuthToken(data.token);
      }
      if (data?.user) {
        setCurrentUser(data.user);
      } else {
        setCurrentUser((prev) => ({ ...prev, standId: newStand.id }));
      }
    } else {
      setCurrentUser((prev) => ({ ...prev, standId: newStand.id }));
    }

    AppStorage.updateStand(newStand);
    setStands(AppStorage.getStands());
    setActiveStandId(newStand.id);
    AppStorage.setActiveStandId(newStand.id);
    void SupabaseSync.upsertStand(newStand);
  };

  const handleContinueAsGuest = () => {
    setAuthToken(null);
    setCurrentUser({
      id: 'guest-buyer',
      username: 'tamu',
      fullName: 'Tamu Siswa',
      role: 'buyer',
      isGuest: true,
    });
    setCurrentRole('buyer');
    setShowLoginPortal(false);
  };

  const handleLogout = async () => {
    const tokenToRevoke = authToken;
    setAuthToken(null);
    setCurrentUser({
      id: 'guest-buyer',
      username: 'tamu',
      fullName: 'Tamu Siswa',
      role: 'buyer',
      isGuest: true,
    });
    setCurrentRole('buyer');
    setShowLoginPortal(false);
    if (tokenToRevoke) {
      try {
        await fetch('/api/auth/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${tokenToRevoke}` },
        });
      } catch {
        // Ignore network errors on logout
      }
    }
  };

  const handleSelectRole = (role: UserRole) => {
    if (role === 'merchant' && currentUser.role !== 'merchant') {
      return;
    }
    setCurrentRole(role);
  };

  // ==================== APP DATA HANDLERS ====================

  const handleUpdateStand = (updatedStand: StandProfile) => {
    AppStorage.updateStand(updatedStand);
    setStands(AppStorage.getStands());
    void SupabaseSync.upsertStand(updatedStand);
  };

  const handleSaveProduct = (product: ProductItem) => {
    AppStorage.saveProduct(product);
    setProducts(AppStorage.getProducts());
    void SupabaseSync.upsertProduct(product);
  };

  const handleDeleteProduct = (productId: string) => {
    AppStorage.deleteProduct(productId);
    setProducts(AppStorage.getProducts());
    void SupabaseSync.deleteProduct(productId);
  };

  const handleAdjustStock = (productId: string, delta: number) => {
    const updated = AppStorage.adjustStock(productId, delta);
    setProducts(AppStorage.getProducts());
    if (updated) {
      void SupabaseSync.updateProductStock(updated.id, updated.stock);
    }
  };

  const handleSetExactStock = (productId: string, stock: number) => {
    const updated = AppStorage.setExactStock(productId, stock);
    setProducts(AppStorage.getProducts());
    if (updated) {
      void SupabaseSync.updateProductStock(updated.id, updated.stock);
    }
  };

  const handleAddTransaction = (newTx: Transaction) => {
    AppStorage.addTransaction(newTx);
    const updatedProducts = AppStorage.getProducts();
    setTransactions(AppStorage.getTransactions());
    setProducts(updatedProducts);
    void SupabaseSync.insertTransaction(newTx, updatedProducts);
  };

  const handleAddReview = (reviewData: {
    productId: string;
    productName: string;
    standId: string;
    buyerName: string;
    buyerGrade: string;
    rating: number;
    comment: string;
  }) => {
    const filterRes = profanityFilter.checkAndFilter(reviewData.comment);

    const newRev: ProductReview = {
      id: `rev-${Date.now()}`,
      productId: reviewData.productId,
      productName: reviewData.productName,
      standId: reviewData.standId,
      buyerName: reviewData.buyerName,
      buyerGrade: reviewData.buyerGrade,
      rating: reviewData.rating,
      comment: filterRes.cleanText,
      originalComment: filterRes.hasProfanity ? reviewData.comment : undefined,
      hasProfanity: filterRes.hasProfanity,
      flaggedWords: filterRes.flaggedWords,
      createdAt: new Date().toISOString(),
    };

    AppStorage.addReview(newRev);
    const updatedStands = AppStorage.getStands();
    setReviews(AppStorage.getReviews());
    setStands(updatedStands);
    const updatedStand = updatedStands.find((s) => s.id === reviewData.standId);
    void SupabaseSync.insertReview(newRev, updatedStand);
  };

  const handleReplyReview = (reviewId: string, reply: string) => {
    AppStorage.replyReview(reviewId, reply);
    setReviews(AppStorage.getReviews());
    void SupabaseSync.replyReview(reviewId, reply);
  };

  const handleOpenReceipt = (tx: Transaction) => {
    setActiveReceipt(tx);
    setIsReceiptOpen(true);
  };

  // Show Login Portal only when user explicitly clicks "Masuk Akun"
  if (showLoginPortal) {
    return (
      <LoginPortal
        onAuthenticated={handleAuthenticated}
        onContinueAsGuest={handleContinueAsGuest}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#FAFAFA] text-slate-900 flex flex-col font-sans">
      {/* Top Navbar Contract */}
      <Navbar
        currentUser={currentUser}
        currentRole={currentRole}
        onSelectRole={handleSelectRole}
        onLogout={handleLogout}
        onOpenLogin={() => setShowLoginPortal(true)}
      />

      {/* Main Viewport Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 pt-7">
        {currentRole === 'buyer' && (
          <BuyerPortal
            currentUser={currentUser}
            stands={stands}
            products={products}
            reviews={reviews}
            announcements={announcements}
            currentTimeString={currentTimeString}
            onAddReview={handleAddReview}
            onOpenLogin={() => setShowLoginPortal(true)}
          />
        )}

        {currentRole === 'merchant' &&
          currentUser.role === 'merchant' &&
          (merchantNeedsStandSetup ? (
            <CreateStandSetup
              currentUser={currentUser}
              onCreateStand={handleCreateMerchantStand}
            />
          ) : (
            <MerchantDashboard
              currentStand={currentStand}
              allStands={stands}
              products={products}
              transactions={transactions}
              reviews={reviews}
              onUpdateStand={handleUpdateStand}
              onSaveProduct={handleSaveProduct}
              onDeleteProduct={handleDeleteProduct}
              onAdjustStock={handleAdjustStock}
              onSetExactStock={handleSetExactStock}
              onAddTransaction={handleAddTransaction}
              onReplyReview={handleReplyReview}
              onOpenReceipt={handleOpenReceipt}
            />
          ))}
      </main>

      {/* Initial Login Announcement Modal */}
      <LoginAnnouncementModal
        isOpen={showLoginAnnouncement && Boolean(currentUser.isGuest) && !showLoginPortal}
        openStandsCount={
          stands.filter(
            (s) => s.isManualOpen && currentTimeString >= s.openTime && currentTimeString <= s.closeTime
          ).length
        }
        readyProductsCount={products.filter((p) => p.stock > 0).length}
        onOpenLogin={() => {
          setShowLoginAnnouncement(false);
          setShowLoginPortal(true);
        }}
        onDismiss={() => setShowLoginAnnouncement(false)}
      />

      {/* Printable Thermal Receipt Modal */}
      <ReceiptModal
        isOpen={isReceiptOpen}
        onClose={() => setIsReceiptOpen(false)}
        transaction={activeReceipt}
        stand={
          activeReceipt
            ? stands.find((s) => s.id === activeReceipt.standId) || currentStand
            : currentStand
        }
      />

      {/* Clean Quiet Footer */}
      <footer className="no-print border-t border-slate-200/80 bg-white py-6 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
            <span className="font-display font-bold text-slate-900 text-sm tracking-tight">
              Bizbite
            </span>
            <span aria-hidden="true">·</span>
            <span>Sistem Kasir & Portal Informasi Kantin Sekolah</span>
          </div>

          <div className="flex items-center gap-3 text-slate-500">
            <span>Portal Kantin &amp; Bisnis Center Sekolah</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
