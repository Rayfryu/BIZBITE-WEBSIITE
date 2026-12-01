import React, { useState, useEffect, useRef } from 'react';
import { StandProfile, ProductItem, ProductReview, SchoolAnnouncement, AuthUser } from '../../types';
import { profanityFilter } from '../../services/profanityFilter';
import {
  Search,
  Star,
  Clock,
  MapPin,
  AlertCircle,
  MessageSquare,
  ClipboardList,
  Check,
  X,
  ChevronLeft,
  ChevronRight,
  Flame,
  LogIn,
  Lock,
  LayoutGrid,
  GalleryHorizontal,
  Megaphone,
} from 'lucide-react';

interface BuyerPortalProps {
  currentUser?: AuthUser | null;
  stands: StandProfile[];
  products: ProductItem[];
  reviews: ProductReview[];
  announcements: SchoolAnnouncement[];
  currentTimeString: string;
  onAddReview: (review: {
    productId: string;
    productName: string;
    standId: string;
    buyerName: string;
    buyerGrade: string;
    rating: number;
    comment: string;
  }) => void;
  onOpenLogin?: () => void;
}

export const BuyerPortal: React.FC<BuyerPortalProps> = ({
  currentUser,
  stands,
  products,
  reviews,
  announcements,
  currentTimeString,
  onAddReview,
  onOpenLogin,
}) => {
  // State filters
  const [selectedStandId, setSelectedStandId] = useState<string>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [onlyInStock, setOnlyInStock] = useState<boolean>(false);
  const [onlyOpenStands, setOnlyOpenStands] = useState<boolean>(false);
  const [standViewMode, setStandViewMode] = useState<'grid' | 'slider'>('grid');
  const standSliderRef = useRef<HTMLDivElement | null>(null);

  const scrollStands = (direction: 'left' | 'right') => {
    if (!standSliderRef.current) return;
    const distance = direction === 'left' ? -310 : 310;
    standSliderRef.current.scrollBy({ left: distance, behavior: 'smooth' });
  };

  // Selected product detail modal
  const [activeProduct, setActiveProduct] = useState<ProductItem | null>(null);

  // Review Form in Modal
  const isAuthenticatedBuyer = Boolean(currentUser && !currentUser.isGuest);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewSuccess, setReviewSuccess] = useState(false);

  useEffect(() => {
    setReviewSuccess(false);
    setReviewComment('');
    setReviewRating(5);
  }, [activeProduct?.id]);

  // Memo order list (Siswa's quick wishlist to present to cashier)
  const [memoItems, setMemoItems] = useState<{ [productId: string]: number }>({});
  const [showMemoDrawer, setShowMemoDrawer] = useState(false);
  const [dismissedAnnouncementId, setDismissedAnnouncementId] = useState<string | null>(null);

  const activeAnnouncement = announcements.find(
    (ann) => ann.isActive && ann.id !== dismissedAnnouncementId
  );

  // Helper to check if a stand is currently open
  const isStandOpen = (stand: StandProfile): boolean => {
    if (!stand.isManualOpen) return false;
    const now = currentTimeString;
    return now >= stand.openTime && now <= stand.closeTime;
  };

  // Filter products
  const filteredProducts = products.filter((p) => {
    // Stand filter
    if (selectedStandId !== 'all' && p.standId !== selectedStandId) return false;

    // Category filter
    if (selectedCategory !== 'all' && p.category !== selectedCategory) return false;

    // In-stock filter
    if (onlyInStock && p.stock <= 0) return false;

    // Open stands filter
    if (onlyOpenStands) {
      const stand = stands.find((s) => s.id === p.standId);
      if (!stand || !isStandOpen(stand)) return false;
    }

    // Search query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchName = p.name.toLowerCase().includes(q);
      const matchSub = p.subtitle.toLowerCase().includes(q);
      const matchDesc = p.description.toLowerCase().includes(q);
      const standName = stands.find((s) => s.id === p.standId)?.name.toLowerCase() || '';
      return matchName || matchSub || matchDesc || standName.includes(q);
    }

    return true;
  });

  const categories = [
    'all',
    'Makanan Berat',
    'Snack & Camilan',
    'Minuman Dingin',
    'ATK & Keperluan Sekolah',
  ];

  // Live profanity check for the comment box
  const profanityCheck = profanityFilter.checkAndFilter(reviewComment);

  const handleSubmitReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAuthenticatedBuyer || !currentUser) {
      setActiveProduct(null);
      onOpenLogin?.();
      return;
    }
    if (!activeProduct || !reviewComment.trim()) return;

    onAddReview({
      productId: activeProduct.id,
      productName: activeProduct.name,
      standId: activeProduct.standId,
      buyerName: currentUser.fullName,
      buyerGrade: currentUser.gradeOrTitle || 'Siswa / Guru',
      rating: reviewRating,
      comment: reviewComment.trim(),
    });

    setReviewSuccess(true);
    setReviewComment('');
    setTimeout(() => {
      setReviewSuccess(false);
    }, 3000);
  };

  const toggleMemoItem = (prod: ProductItem) => {
    setMemoItems((prev) => {
      const current = prev[prod.id] || 0;
      if (current > 0) {
        const next = { ...prev };
        delete next[prod.id];
        return next;
      } else {
        return { ...prev, [prod.id]: 1 };
      }
    });
  };

  const memoTotalCount = Object.values(memoItems).reduce((a, b) => a + b, 0);

  return (
    <div className="space-y-6 pb-20">
      {/* Slim Dismissible School Announcement Strip */}
      {activeAnnouncement && (
        <div className="flex items-center justify-between gap-3 px-4 py-2.5 bg-amber-50/90 border border-amber-200/80 rounded-xl text-xs text-amber-950">
          <div className="flex items-center gap-2.5 min-w-0">
            <Megaphone className="w-3.5 h-3.5 text-amber-600 shrink-0" />
            <p className="truncate">
              <span className="font-semibold">{activeAnnouncement.title}:</span>{' '}
              <span className="text-amber-900/90">{activeAnnouncement.message}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={() => setDismissedAnnouncementId(activeAnnouncement.id)}
            aria-label="Tutup pengumuman sekolah"
            className="p-1 text-amber-700 hover:text-amber-950 hover:bg-amber-100 rounded-md transition-colors cursor-pointer shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Modern Bordered Hero CTA Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-slate-800 bg-gradient-to-br from-slate-900 via-slate-900 to-slate-800 p-6 sm:p-8 text-white shadow-sm">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full bg-emerald-500/15 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-24 h-64 w-64 rounded-full bg-sky-500/10 blur-3xl"
        />

        <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2.5 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-300 font-medium">
              <span>Portal Kantin Real-Time</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono text-emerald-400">
                {stands.filter((s) => isStandOpen(s)).length} Stand Sedang Buka
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono">{products.filter((p) => p.stock > 0).length} Menu Ready</span>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white text-balance">
              Cek Menu & Stok Kantin Tanpa Ribet Jalan ke Kantin
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-xl">
              Pantau sisa porsi, harga, dan stand yang sedang buka langsung dari kelas sebelum turun istirahat.
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => {
                setOnlyInStock(true);
                setOnlyOpenStands(true);
                const el = document.getElementById('katalog-produk');
                if (el) {
                  el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }
              }}
              className="inline-flex items-center gap-2 px-5 py-3 text-xs sm:text-sm font-semibold text-slate-900 bg-white hover:bg-emerald-50 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
            >
              <span>Cek Menu Kantin</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="relative mt-6 pt-4 border-t border-white/10 flex items-start gap-2.5 text-xs text-slate-300">
          <Check className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="leading-relaxed">
              <strong className="text-white">Stok & Jam Buka Akurat</strong> — Klik tombol di atas untuk langsung menyaring menu yang masih ready di stand yang sedang buka.
            </p>
            <p className="leading-relaxed text-slate-300">
              <strong className="text-white">Pesan Lebih Praktis</strong> — Catat menu pilihanmu ke Memo Pesanan dari kelas, lalu tunjukkan langsung saat tiba di kasir stand.
            </p>
          </div>
        </div>
      </div>

      {/* Stand Overview Cards (Grid & Slider Switchable with small square stand photo on left) */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100 text-xs">
          <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-3">
            <span className="font-display font-bold text-slate-900 tracking-tight text-base">
              Daftar Stand Terverifikasi ({stands.length})
            </span>
            <span className="text-slate-500 font-mono tabular-nums text-[11px]">
              Waktu Sekarang: {currentTimeString} WIB
            </span>
          </div>

          <div className="flex items-center gap-2">
            {standViewMode === 'slider' && (
              <div className="flex items-center gap-1 mr-1">
                <button
                  type="button"
                  onClick={() => scrollStands('left')}
                  aria-label="Geser stand ke kiri"
                  className="w-8 h-8 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 flex items-center justify-center transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollStands('right')}
                  aria-label="Geser stand ke kanan"
                  className="w-8 h-8 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 flex items-center justify-center transition-colors cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}

            <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-xl">
              <button
                type="button"
                onClick={() => setStandViewMode('grid')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                  standViewMode === 'grid'
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span>Grid</span>
              </button>
              <button
                type="button"
                onClick={() => setStandViewMode('slider')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                  standViewMode === 'slider'
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <GalleryHorizontal className="w-3.5 h-3.5" />
                <span>Slider</span>
              </button>
            </div>
          </div>
        </div>

        {stands.length === 0 ? (
          <div className="py-10 px-4 text-center rounded-xl border border-dashed border-slate-200 bg-slate-50/70 space-y-2.5">
            <p className="text-sm font-semibold text-slate-800">
              Belum ada stand kantin yang terdaftar saat ini
            </p>
            <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
              Daftar atau masuk sebagai Pedagang untuk membuat profil stand baru dan mulai menambahkan menu kantin.
            </p>
            {onOpenLogin && (
              <button
                type="button"
                onClick={onOpenLogin}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Masuk / Daftar Pedagang</span>
              </button>
            )}
          </div>
        ) : (
          <div
            ref={standSliderRef}
            className={
              standViewMode === 'slider'
                ? 'flex items-stretch gap-3.5 overflow-x-auto snap-x snap-mandatory scroll-smooth no-scrollbar pb-1 pt-0.5'
                : 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5'
            }
          >
            {stands.map((stand) => {
              const open = isStandOpen(stand);
              const isSelected = selectedStandId === stand.id;

              return (
                <div
                  key={stand.id}
                  onClick={() => setSelectedStandId(isSelected ? 'all' : stand.id)}
                  className={`group rounded-xl p-3.5 transition-all duration-200 cursor-pointer flex flex-col justify-between ${
                    standViewMode === 'slider' ? 'w-[272px] sm:w-[292px] shrink-0 snap-start' : ''
                  } ${
                    isSelected
                      ? 'bg-slate-50 border-2 border-slate-900 shadow-sm'
                      : 'bg-white border border-slate-200/90 hover:border-slate-300 hover:-translate-y-0.5 hover:shadow-md'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    {/* Small Square Stand Photo on Left */}
                    <div className="w-14 h-14 rounded-lg overflow-hidden shrink-0 border border-slate-200/80 bg-slate-100">
                      <img
                        src={stand.imageUrl}
                        alt={stand.name}
                        referrerPolicy="no-referrer"
                        onError={(e) => {
                          e.currentTarget.src = '/src/assets/images/canteen_stall_food_1793782634627.jpg';
                        }}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    </div>

                    {/* Stand Info on Right */}
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-start justify-between gap-1.5">
                        <span className="text-xs font-bold text-slate-900 leading-snug line-clamp-1">
                          {stand.name}
                        </span>
                        <span
                          className={`text-[10px] font-bold shrink-0 ${
                            open ? 'text-emerald-600' : 'text-rose-600'
                          }`}
                        >
                          {open ? 'Buka' : 'Tutup'}
                        </span>
                      </div>

                      <div className="text-[11px] text-slate-500 space-y-0.5">
                        <div className="flex items-center gap-1">
                          <Clock className="w-3 h-3 text-slate-400 shrink-0" />
                          <span className="truncate tabular-nums">
                            {stand.openTime} - {stand.closeTime} WIB
                          </span>
                        </div>
                        <div className="flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                          <span className="truncate">{stand.location}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="pt-2.5 mt-3 border-t border-slate-100 flex items-center justify-between text-[11px]">
                    <div className="flex items-center gap-1 text-amber-500 font-semibold font-mono tabular-nums">
                      <Star className="w-3 h-3 fill-amber-400" />
                      <span>{stand.rating.toFixed(1)}</span>
                      <span className="text-slate-400 font-normal">({stand.totalReviews})</span>
                    </div>
                    <span className="text-slate-600 group-hover:text-slate-900 font-semibold transition-colors">
                      {isSelected ? 'Tampilkan Semua' : 'Filter Menu →'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Hero Search & Real-time Indicator Header */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-2xs space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
              Katalog & Ketersediaan Stok Kantin
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Pantau menu, stok aktual, jam buka stand, dan ulasan sebelum turun istirahat.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowMemoDrawer(true)}
              className="relative flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <ClipboardList className="w-4 h-4 text-slate-700" />
              <span>Memo Pesanan</span>
              {memoTotalCount > 0 && (
                <span className="bg-slate-900 text-white text-[11px] font-bold font-mono px-1.5 py-0.5 rounded-md">
                  {memoTotalCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Search bar & quick filters */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 pt-1">
          <div className="md:col-span-6 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Cari soto, geprek, es teh, boba, buku catatan..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-slate-900/10 focus:border-slate-400 focus:bg-white transition-all text-slate-800 placeholder-slate-400"
            />
          </div>

          <div className="md:col-span-3">
            <select
              value={selectedStandId}
              onChange={(e) => setSelectedStandId(e.target.value)}
              className="w-full py-2.5 px-3 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-slate-900/10 focus:border-slate-400 text-slate-800 font-medium cursor-pointer"
            >
              <option value="all">Semua Stand Kantin ({stands.length})</option>
              {stands.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3 flex items-center gap-4 px-1">
            <label className="flex items-center gap-2 text-xs text-slate-700 font-medium cursor-pointer select-none whitespace-nowrap">
              <input
                type="checkbox"
                checked={onlyInStock}
                onChange={(e) => setOnlyInStock(e.target.checked)}
                className="w-4 h-4 rounded text-slate-900 focus:ring-0 border-slate-300 cursor-pointer"
              />
              <span>Stok Ready</span>
            </label>

            <label className="flex items-center gap-2 text-xs text-slate-700 font-medium cursor-pointer select-none whitespace-nowrap">
              <input
                type="checkbox"
                checked={onlyOpenStands}
                onChange={(e) => setOnlyOpenStands(e.target.checked)}
                className="w-4 h-4 rounded text-slate-900 focus:ring-0 border-slate-300 cursor-pointer"
              />
              <span>Stand Buka</span>
            </label>
          </div>
        </div>

        {/* Category Segmented Control */}
        <div className="flex items-center gap-1.5 overflow-x-auto pt-3 pb-0.5 no-scrollbar border-t border-slate-100">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3.5 py-2 text-xs font-medium rounded-xl whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                selectedCategory === cat
                  ? 'bg-slate-900 text-white shadow-2xs'
                  : 'text-slate-600 bg-slate-50 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              {cat === 'all' ? 'Semua Kategori' : cat}
            </button>
          ))}
        </div>
      </div>

      {/* Products Grid */}
      <div id="katalog-produk" className="space-y-4 scroll-mt-20">
        <div className="flex items-center justify-between px-1">
          <div className="text-xs text-slate-500 font-medium tabular-nums">
            Menampilkan <span className="font-semibold text-slate-800">{filteredProducts.length}</span> dari{' '}
            <span className="font-semibold text-slate-800">{products.length}</span> menu kantin
          </div>
          {selectedStandId !== 'all' && (
            <button
              onClick={() => setSelectedStandId('all')}
              className="text-xs text-slate-600 hover:text-slate-900 underline font-medium cursor-pointer"
            >
              Reset filter stand
            </button>
          )}
        </div>

        {filteredProducts.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center space-y-3">
            <AlertCircle className="w-10 h-10 text-slate-300 mx-auto" />
            <h3 className="font-display text-base font-semibold text-slate-800">
              Tidak ada produk ditemukan
            </h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto leading-relaxed">
              Coba sesuaikan kata kunci pencarian, ubah filter kategori, atau tampilkan stand yang
              sedang tutup.
            </p>
            <button
              onClick={() => {
                setSearchQuery('');
                setSelectedStandId('all');
                setSelectedCategory('all');
                setOnlyInStock(false);
                setOnlyOpenStands(false);
              }}
              className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-xl hover:bg-slate-800 transition-colors cursor-pointer"
            >
              Reset Semua Filter
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {filteredProducts.map((prod) => {
              const stand = stands.find((s) => s.id === prod.standId);
              const open = stand ? isStandOpen(stand) : false;
              const prodReviews = reviews.filter((r) => r.productId === prod.id);
              const avgRating =
                prodReviews.length > 0
                  ? prodReviews.reduce((sum, r) => sum + r.rating, 0) / prodReviews.length
                  : 4.8;
              const inMemo = (memoItems[prod.id] || 0) > 0;

              return (
                <div
                  key={prod.id}
                  className="bg-white border border-slate-200/90 rounded-2xl overflow-hidden hover:border-slate-300 hover:-translate-y-0.5 hover:shadow-md transition-all duration-200 flex flex-col justify-between group shadow-2xs"
                >
                  {/* Product Image & Crisp Status Tag */}
                  <div className="relative aspect-4/3 bg-slate-100 overflow-hidden">
                    <img
                      src={prod.imageUrl}
                      alt={prod.name}
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        e.currentTarget.src = '/src/assets/images/dish_soto_ayam_1793782634189.jpg';
                      }}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-black/40 to-transparent" />

                    {/* Stock Alert Tag */}
                    <div className="absolute top-2.5 right-2.5">
                      {prod.stock === 0 ? (
                        <span className="bg-rose-600 text-white text-[11px] font-bold px-2.5 py-0.5 rounded-md shadow-xs">
                          Habis
                        </span>
                      ) : prod.stock <= prod.minStockAlert ? (
                        <span className="bg-amber-500 text-slate-950 text-[11px] font-bold px-2.5 py-0.5 rounded-md shadow-xs font-mono">
                          Sisa {prod.stock}
                        </span>
                      ) : (
                        <span className="bg-slate-900/85 backdrop-blur-xs text-white text-[11px] font-medium px-2.5 py-0.5 rounded-md shadow-xs font-mono">
                          Stok {prod.stock}
                        </span>
                      )}
                    </div>

                    {/* Popular indicator */}
                    {prod.isPopular && (
                      <div className="absolute top-2.5 left-2.5 flex items-center gap-1 bg-amber-400 text-slate-950 text-[10px] font-bold px-2 py-0.5 rounded-md shadow-xs">
                        <Flame className="w-3 h-3 fill-slate-950" />
                        <span>Favorit</span>
                      </div>
                    )}
                  </div>

                  {/* Product Info */}
                  <div className="p-4 flex-1 flex flex-col justify-between space-y-3.5">
                    <div className="space-y-1.5">
                      {/* Stand Name, Open state & Category */}
                      <div className="flex items-center gap-1.5 text-[11px] text-slate-500 font-medium truncate">
                        <span className="truncate text-slate-700 font-semibold">
                          {stand?.name.split(' - ')[1] || stand?.name}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className={open ? 'text-emerald-600 font-semibold' : 'text-rose-600 font-semibold'}>
                          {open ? 'Buka' : 'Tutup'}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="truncate">{prod.category}</span>
                      </div>

                      {/* Product Title & Subtitle */}
                      <h3
                        onClick={() => setActiveProduct(prod)}
                        className="font-display font-semibold text-base text-slate-900 group-hover:text-slate-700 cursor-pointer transition-colors line-clamp-1 leading-snug"
                      >
                        {prod.name}
                      </h3>
                      <p className="text-xs text-slate-500 line-clamp-1">{prod.subtitle}</p>

                      <p className="text-[11px] text-slate-600 line-clamp-2 pt-0.5 leading-relaxed">
                        {prod.description}
                      </p>
                    </div>

                    {/* Price, Stock and Review Count */}
                    <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between">
                      <div>
                        <div className="text-[11px] text-slate-400">Harga</div>
                        <div className="text-base font-bold text-slate-900 font-mono tabular-nums">
                          Rp {prod.price.toLocaleString('id-ID')}
                        </div>
                      </div>

                      <div className="text-right">
                        <div className="flex items-center justify-end gap-1 text-amber-500 text-xs font-semibold font-mono tabular-nums">
                          <Star className="w-3.5 h-3.5 fill-amber-400" />
                          <span>{avgRating.toFixed(1)}</span>
                          <span className="text-slate-400 font-normal">
                            ({prodReviews.length})
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-500 tabular-nums">
                          Terjual {prod.totalSold || 0}
                        </div>
                      </div>
                    </div>

                    {/* Interactive Action: Detail & Memo */}
                    <div className="pt-1 flex items-center gap-2">
                      <button
                        onClick={() => setActiveProduct(prod)}
                        className="flex-1 py-2 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer text-center"
                      >
                        Ulasan & Rating ({prodReviews.length})
                      </button>

                      <button
                        onClick={() => toggleMemoItem(prod)}
                        disabled={prod.stock === 0}
                        className={`p-2 rounded-xl transition-colors cursor-pointer ${
                          inMemo
                            ? 'bg-emerald-600 text-white'
                            : prod.stock === 0
                            ? 'bg-slate-100 text-slate-300 cursor-not-allowed'
                            : 'bg-slate-900 text-white hover:bg-slate-800'
                        }`}
                        title={inMemo ? 'Hapus dari memo' : 'Simpan di memo pesanan'}
                      >
                        {inMemo ? <Check className="w-4 h-4" /> : <ClipboardList className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Product Detail & Review Modal */}
      {activeProduct && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto"
          onClick={() => setActiveProduct(null)}
        >
          <div
            className="bg-white border border-slate-200 rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden my-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/70">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-slate-600">
                  {stands.find((s) => s.id === activeProduct.standId)?.name}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setActiveProduct(null)}
                aria-label="Tutup detail menu"
                className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 rounded-lg transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto space-y-6">
              {/* Product Hero Details */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div className="aspect-4/3 rounded-xl overflow-hidden bg-slate-100 border border-slate-200/80">
                  <img
                    src={activeProduct.imageUrl}
                    alt={activeProduct.name}
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                      e.currentTarget.src = '/src/assets/images/dish_soto_ayam_1793782634189.jpg';
                    }}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="flex flex-col justify-between space-y-3">
                  <div>
                    <h2 className="font-display text-xl font-bold text-slate-900 tracking-tight">
                      {activeProduct.name}
                    </h2>
                    <p className="text-xs font-medium text-slate-500 mt-0.5">
                      {activeProduct.subtitle}
                    </p>
                    <p className="text-xs text-slate-600 mt-2.5 leading-relaxed">
                      {activeProduct.description}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-slate-100 space-y-1.5 tabular-nums">
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-slate-500">Harga Satuan</span>
                      <span className="text-lg font-bold text-slate-900 font-mono">
                        Rp {activeProduct.price.toLocaleString('id-ID')}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-slate-500">Stok Real-Time</span>
                      <span
                        className={`text-xs font-bold font-mono ${
                          activeProduct.stock === 0
                            ? 'text-rose-600'
                            : activeProduct.stock <= 5
                            ? 'text-amber-600'
                            : 'text-emerald-700'
                        }`}
                      >
                        {activeProduct.stock > 0
                          ? `${activeProduct.stock} porsi ready`
                          : 'Stok Habis'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Reviews Section */}
              <div className="border-t border-slate-100 pt-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <MessageSquare className="w-4 h-4 text-slate-700" />
                    <h4 className="font-display text-sm font-bold text-slate-900">
                      Ulasan & Rating Siswa
                    </h4>
                  </div>
                  <span className="text-[11px] text-slate-500">
                    Dilengkapi filter kata kasar otomatis
                  </span>
                </div>

                {/* Existing Reviews List */}
                <div className="divide-y divide-slate-100 border border-slate-200/80 rounded-xl bg-slate-50/40">
                  {reviews.filter((r) => r.productId === activeProduct.id).length === 0 ? (
                    <p className="text-xs text-slate-500 py-5 px-4 text-center">
                      Belum ada ulasan untuk menu ini. Jadilah siswa pertama yang memberikan
                      rating!
                    </p>
                  ) : (
                    reviews
                      .filter((r) => r.productId === activeProduct.id)
                      .map((rev) => (
                        <div key={rev.id} className="p-3.5 space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span className="text-xs font-bold text-slate-900 truncate">
                                {rev.buyerName}
                              </span>
                              <span className="text-[11px] text-slate-400 truncate">
                                · {rev.buyerGrade}
                              </span>
                            </div>
                            <div className="flex items-center gap-0.5 text-amber-500 shrink-0">
                              {Array.from({ length: 5 }).map((_, i) => (
                                <Star
                                  key={i}
                                  className={`w-3 h-3 ${
                                    i < rev.rating ? 'fill-amber-400' : 'text-slate-300'
                                  }`}
                                />
                              ))}
                            </div>
                          </div>

                          <p className="text-xs text-slate-700 leading-relaxed">{rev.comment}</p>

                          {rev.replyFromMerchant && (
                            <div className="mt-2 pl-3 border-l-2 border-slate-300 text-[11px] text-slate-600 bg-white p-2.5 rounded-r-lg">
                              <span className="font-semibold text-slate-900">Respon Penjual: </span>
                              {rev.replyFromMerchant}
                            </div>
                          )}
                        </div>
                      ))
                  )}
                </div>

                {/* Write a Review Form (Requires Logged-In Account) */}
                {!isAuthenticatedBuyer ? (
                  <div className="bg-slate-50 border border-slate-200/90 rounded-xl p-5 text-center space-y-3">
                    <div className="w-10 h-10 rounded-full bg-slate-200/80 text-slate-700 flex items-center justify-center mx-auto">
                      <Lock className="w-4 h-4" />
                    </div>
                    <div className="space-y-1">
                      <h5 className="font-display text-xs sm:text-sm font-bold text-slate-900">
                        Masuk Akun Pembeli untuk Beri Rating & Komentar
                      </h5>
                      <p className="text-[11px] text-slate-500 max-w-md mx-auto leading-relaxed">
                        Katalog dan stok kantin bebas dilihat siapa saja. Untuk memberi rating bintang
                        dan menulis komentar ulasan pada menu{' '}
                        <span className="font-semibold text-slate-700">{activeProduct.name}</span>,
                        silakan masuk atau daftar akun Pembeli terlebih dahulu.
                      </p>
                    </div>
                    {onOpenLogin && (
                      <button
                        type="button"
                        onClick={() => {
                          setActiveProduct(null);
                          onOpenLogin();
                        }}
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-xl transition-colors cursor-pointer shadow-2xs"
                      >
                        <LogIn className="w-3.5 h-3.5" />
                        <span>Masuk / Daftar Akun Pembeli</span>
                      </button>
                    )}
                  </div>
                ) : (
                  <form
                    onSubmit={handleSubmitReview}
                    className="bg-slate-50/80 border border-slate-200/90 rounded-xl p-4 space-y-3"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2.5 border-b border-slate-200/80">
                      <div className="text-xs font-bold text-slate-900">
                        Beri Rating & Komentar untuk {activeProduct.name}
                      </div>
                      <div className="text-[11px] text-slate-600 bg-white px-2.5 py-1 rounded-lg border border-slate-200 font-medium">
                        Mengulas sebagai:{' '}
                        <span className="font-bold text-slate-900">{currentUser?.fullName}</span>
                        {currentUser?.gradeOrTitle ? ` · ${currentUser.gradeOrTitle}` : ''}
                      </div>
                    </div>

                    {/* Rating Selector */}
                    <div>
                      <label className="text-[11px] font-medium text-slate-600 block mb-1">
                        Pilih Rating Bintang
                      </label>
                      <div className="flex items-center gap-1.5">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            type="button"
                            onClick={() => setReviewRating(star)}
                            className="p-1 hover:scale-110 transition-transform cursor-pointer"
                          >
                            <Star
                              className={`w-5 h-5 ${
                                star <= reviewRating
                                  ? 'fill-amber-400 text-amber-500'
                                  : 'text-slate-300'
                              }`}
                            />
                          </button>
                        ))}
                        <span className="text-xs font-semibold text-slate-700 ml-2">
                          {reviewRating === 5
                            ? 'Sangat Lezat & Direkomendasikan!'
                            : reviewRating === 4
                            ? 'Enak & Porsi Pas'
                            : reviewRating === 3
                            ? 'Cukup Enak'
                            : reviewRating === 2
                            ? 'Perlu Ditingkatkan'
                            : 'Kurang Enak'}
                        </span>
                      </div>
                    </div>

                    {/* Comment Input with Live Bad Word Warning */}
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="text-[11px] font-medium text-slate-600">
                          Komentar Rasa, Kebersihan & Pelayanan
                        </label>
                        {profanityCheck.hasProfanity && (
                          <span className="text-[10px] text-amber-600 font-semibold flex items-center gap-1">
                            <AlertCircle className="w-3 h-3" />
                            Terdeteksi kata kasar: disensor otomatis
                          </span>
                        )}
                      </div>
                      <textarea
                        rows={2}
                        placeholder="Bagaimana rasa hidangannya? Berikan masukan yang sopan dan membangun..."
                        value={reviewComment}
                        onChange={(e) => setReviewComment(e.target.value)}
                        required
                        className="w-full text-xs p-3 bg-white border border-slate-200 rounded-xl focus:border-slate-400 focus:ring-2 focus:ring-slate-900/10 focus:outline-hidden resize-none transition-all"
                      />
                      {profanityCheck.hasProfanity && (
                        <div className="text-[11px] text-slate-500 bg-amber-50 border border-amber-200 p-2.5 rounded-lg mt-1.5">
                          Pratinjau setelah sensor:{' '}
                          <span className="font-semibold text-slate-800">
                            {profanityCheck.cleanText}
                          </span>
                        </div>
                      )}
                    </div>

                    {reviewSuccess && (
                      <div className="text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 p-2.5 rounded-xl flex items-center gap-1.5">
                        <Check className="w-4 h-4" />
                        <span>Ulasan & rating berhasil dikirim! Terima kasih atas partisipasinya.</span>
                      </div>
                    )}

                    <button
                      type="submit"
                      className="w-full py-2.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-xl transition-colors cursor-pointer shadow-2xs"
                    >
                      Kirim Komentar & Rating
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Quick Order Memo Drawer */}
      {showMemoDrawer && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-xs"
          onClick={() => setShowMemoDrawer(false)}
        >
          <div
            className="bg-white w-full max-w-md h-full flex flex-col shadow-2xl border-l border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50/70">
              <div className="flex items-center gap-2">
                <ClipboardList className="w-5 h-5 text-slate-900" />
                <h3 className="font-display font-bold text-sm text-slate-900">
                  Memo Pesanan Siap Beli
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowMemoDrawer(false)}
                aria-label="Tutup memo pesanan"
                className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 rounded-lg transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto flex-1 space-y-3">
              <div className="text-xs text-slate-600 bg-slate-50 p-3.5 rounded-xl border border-slate-200/80 leading-relaxed">
                Tunjukkan daftar ini ke kasir stand saat kamu tiba di kantin agar transaksi lebih
                cepat dan tidak perlu mengingat-ingat.
              </div>

              {memoTotalCount === 0 ? (
                <div className="py-12 text-center text-slate-400 text-xs">
                  Belum ada item di memo belanja kamu.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {Object.entries(memoItems).map(([prodId, qty]) => {
                    const prod = products.find((p) => p.id === prodId);
                    if (!prod) return null;
                    const stand = stands.find((s) => s.id === prod.standId);

                    return (
                      <div
                        key={prodId}
                        className="p-3.5 bg-white border border-slate-200/90 rounded-xl flex items-center justify-between text-xs shadow-2xs"
                      >
                        <div className="space-y-0.5 min-w-0 pr-3">
                          <div className="font-semibold text-slate-900 truncate">{prod.name}</div>
                          <div className="text-[11px] text-slate-500 tabular-nums">
                            {stand?.name.split(' - ')[1] || stand?.name} · Rp{' '}
                            {prod.price.toLocaleString('id-ID')}
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              setMemoItems((prev) => {
                                const next = { ...prev };
                                if (next[prodId] > 1) {
                                  next[prodId]--;
                                } else {
                                  delete next[prodId];
                                }
                                return next;
                              })
                            }
                            className="w-7 h-7 rounded-lg bg-slate-100 hover:bg-slate-200 flex items-center justify-center font-bold text-slate-700 cursor-pointer transition-colors"
                          >
                            -
                          </button>
                          <span className="font-mono font-bold text-slate-900 w-5 text-center tabular-nums">
                            {qty}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setMemoItems((prev) => ({
                                ...prev,
                                [prodId]: (prev[prodId] || 0) + 1,
                              }))
                            }
                            className="w-7 h-7 rounded-lg bg-slate-100 hover:bg-slate-200 flex items-center justify-center font-bold text-slate-700 cursor-pointer transition-colors"
                          >
                            +
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {memoTotalCount > 0 && (
              <div className="p-5 border-t border-slate-200 bg-slate-50/80 space-y-3">
                <div className="flex justify-between items-center text-sm font-bold text-slate-900">
                  <span>Estimasi Total</span>
                  <span className="font-mono tabular-nums">
                    Rp{' '}
                    {Object.entries(memoItems)
                      .reduce((total, [prodId, qty]) => {
                        const prod = products.find((p) => p.id === prodId);
                        return total + (prod ? prod.price * qty : 0);
                      }, 0)
                      .toLocaleString('id-ID')}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setMemoItems({})}
                  className="w-full py-2.5 text-xs font-semibold text-rose-600 bg-white border border-rose-200 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer"
                >
                  Bersihkan Memo
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
