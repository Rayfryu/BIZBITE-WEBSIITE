import React, { useState, useMemo, useEffect } from 'react';
import {
  StandProfile,
  ProductItem,
  Transaction,
  ProductReview,
} from '../../types';
import { exportProfitReportToExcel } from '../../services/excelExport';
import {
  Store,
  ShoppingCart,
  Package,
  FileSpreadsheet,
  BarChart3,
  Star,
  Plus,
  Edit2,
  Trash2,
  Printer,
  CheckCircle2,
  Clock,
  MapPin,
  TrendingUp,
  DollarSign,
  AlertTriangle,
  RotateCcw,
  Search,
  MessageSquare,
  Receipt,
  Calendar,
  Power,
  X,
} from 'lucide-react';

interface MerchantDashboardProps {
  currentStand: StandProfile;
  allStands: StandProfile[];
  products: ProductItem[];
  transactions: Transaction[];
  reviews: ProductReview[];
  onUpdateStand: (stand: StandProfile) => void;
  onSaveProduct: (product: ProductItem) => void;
  onDeleteProduct: (productId: string) => void;
  onAdjustStock: (productId: string, delta: number) => void;
  onSetExactStock: (productId: string, stock: number) => void;
  onAddTransaction: (transaction: Transaction) => void;
  onReplyReview: (reviewId: string, reply: string) => void;
  onOpenReceipt: (tx: Transaction) => void;
}

export const MerchantDashboard: React.FC<MerchantDashboardProps> = ({
  currentStand,
  products,
  transactions,
  reviews,
  onUpdateStand,
  onSaveProduct,
  onDeleteProduct,
  onAdjustStock,
  onSetExactStock,
  onAddTransaction,
  onReplyReview,
  onOpenReceipt,
}) => {
  // Navigation sub-tabs
  const [activeTab, setActiveTab] = useState<
    'pos' | 'products' | 'reports' | 'stats' | 'profile' | 'reviews'
  >('pos');

  // Filter products belonging to current stand
  const standProducts = useMemo(
    () => products.filter((p) => p.standId === currentStand.id),
    [products, currentStand.id]
  );

  // Filter transactions belonging to current stand
  const standTransactions = useMemo(
    () => transactions.filter((t) => t.standId === currentStand.id),
    [transactions, currentStand.id]
  );

  // Filter reviews belonging to current stand
  const standReviews = useMemo(
    () => reviews.filter((r) => r.standId === currentStand.id),
    [reviews, currentStand.id]
  );

  // ==================== POS / KASIR INSTAN STATE ====================
  const [posCart, setPosCart] = useState<{ [productId: string]: number }>({});
  const [posPaymentMethod, setPosPaymentMethod] = useState<
    'Tunai' | 'QRIS Kantin' | 'Kasir Cepat'
  >('Tunai');
  const [posCashPaid, setPosCashPaid] = useState<number>(0);
  const [posBuyerName, setPosBuyerName] = useState<string>('Siswa Istirahat');
  const [posSearch, setPosSearch] = useState<string>('');

  const cartTotalAmount = useMemo(() => {
    return Object.entries(posCart).reduce((sum, [pId, qty]) => {
      const prod = standProducts.find((p) => p.id === pId);
      return sum + (prod ? prod.price * qty : 0);
    }, 0);
  }, [posCart, standProducts]);

  const cartTotalCost = useMemo(() => {
    return Object.entries(posCart).reduce((sum, [pId, qty]) => {
      const prod = standProducts.find((p) => p.id === pId);
      return sum + (prod ? prod.costPrice * qty : 0);
    }, 0);
  }, [posCart, standProducts]);

  const cartChange = Math.max(0, posCashPaid - cartTotalAmount);

  const handleAddToCart = (product: ProductItem) => {
    if (product.stock <= 0) return;
    setPosCart((prev) => {
      const current = prev[product.id] || 0;
      if (current >= product.stock) return prev; // Cannot exceed stock
      return { ...prev, [product.id]: current + 1 };
    });
  };

  const handleUpdateCartQty = (productId: string, newQty: number) => {
    const prod = standProducts.find((p) => p.id === productId);
    if (!prod) return;
    if (newQty <= 0) {
      setPosCart((prev) => {
        const next = { ...prev };
        delete next[productId];
        return next;
      });
    } else {
      const validQty = Math.min(newQty, prod.stock);
      setPosCart((prev) => ({ ...prev, [productId]: validQty }));
    }
  };

  const handleCompleteTransaction = () => {
    if (Object.keys(posCart).length === 0) return;

    const items = Object.entries(posCart).map(([productId, quantity]) => {
      const prod = standProducts.find((p) => p.id === productId)!;
      const subtotal = prod.price * quantity;
      const cost = prod.costPrice * quantity;
      return {
        productId: prod.id,
        productName: prod.name,
        price: prod.price,
        costPrice: prod.costPrice,
        quantity,
        subtotal,
        profit: subtotal - cost,
      };
    });

    const now = new Date();
    const dateCode = now.toISOString().slice(0, 10).replace(/-/g, '');
    const randNum = Math.floor(100 + Math.random() * 900);
    const invoiceNumber = `INV-${dateCode}-${randNum}`;

    const newTx: Transaction = {
      id: `tx-${Date.now()}`,
      invoiceNumber,
      standId: currentStand.id,
      standName: currentStand.name,
      timestamp: now.toISOString(),
      items,
      totalAmount: cartTotalAmount,
      totalCost: cartTotalCost,
      totalProfit: cartTotalAmount - cartTotalCost,
      paymentMethod: posPaymentMethod,
      cashPaid: posPaymentMethod === 'Tunai' ? posCashPaid || cartTotalAmount : undefined,
      change: posPaymentMethod === 'Tunai' ? cartChange : undefined,
      buyerName: posBuyerName.trim() || 'Pembeli Fisik',
    };

    onAddTransaction(newTx);
    onOpenReceipt(newTx);

    // Reset POS
    setPosCart({});
    setPosCashPaid(0);
    setPosBuyerName('Siswa Istirahat');
  };

  // ==================== PRODUCT CRUD MODAL STATE ====================
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<ProductItem | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [formName, setFormName] = useState('');
  const [formSubtitle, setFormSubtitle] = useState('');
  const [formCategory, setFormCategory] = useState<ProductItem['category']>('Makanan Berat');
  const [formDescription, setFormDescription] = useState('');
  const [formPrice, setFormPrice] = useState(10000);
  const [formCostPrice, setFormCostPrice] = useState(6000);
  const [formStock, setFormStock] = useState(25);
  const [formImageUrl, setFormImageUrl] = useState('');

  const openAddProductModal = () => {
    setEditingProduct(null);
    setFormName('');
    setFormSubtitle('');
    setFormCategory('Makanan Berat');
    setFormDescription('');
    setFormPrice(12000);
    setFormCostPrice(7500);
    setFormStock(20);
    setFormImageUrl('/src/assets/images/dish_soto_ayam_1793782634189.jpg');
    setIsProductModalOpen(true);
  };

  const openEditProductModal = (prod: ProductItem) => {
    setEditingProduct(prod);
    setFormName(prod.name);
    setFormSubtitle(prod.subtitle);
    setFormCategory(prod.category);
    setFormDescription(prod.description);
    setFormPrice(prod.price);
    setFormCostPrice(prod.costPrice);
    setFormStock(prod.stock);
    setFormImageUrl(prod.imageUrl);
    setIsProductModalOpen(true);
  };

  const handleSaveProductForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim()) return;

    const newOrUpdated: ProductItem = {
      id: editingProduct ? editingProduct.id : `prod-${Date.now()}`,
      standId: currentStand.id,
      name: formName.trim(),
      subtitle: formSubtitle.trim(),
      category: formCategory,
      description: formDescription.trim(),
      price: Number(formPrice) || 0,
      costPrice: Number(formCostPrice) || 0,
      stock: Math.max(0, Number(formStock) || 0),
      minStockAlert: 5,
      imageUrl: formImageUrl || '/src/assets/images/dish_soto_ayam_1793782634189.jpg',
      totalSold: editingProduct ? editingProduct.totalSold : 0,
      createdAt: editingProduct ? editingProduct.createdAt : new Date().toISOString(),
    };

    onSaveProduct(newOrUpdated);
    setIsProductModalOpen(false);
  };

  // ==================== STORE PROFILE STATE ====================
  const [profileName, setProfileName] = useState(currentStand.name);
  const [profileTagline, setProfileTagline] = useState(currentStand.tagline);
  const [profileLocation, setProfileLocation] = useState(currentStand.location);
  const [profileOwner, setProfileOwner] = useState(currentStand.ownerName);
  const [profilePhone, setProfilePhone] = useState(currentStand.phone);
  const [profileOpenTime, setProfileOpenTime] = useState(currentStand.openTime);
  const [profileCloseTime, setProfileCloseTime] = useState(currentStand.closeTime);
  const [profileManualOpen, setProfileManualOpen] = useState(currentStand.isManualOpen);
  const [profileImageUrl, setProfileImageUrl] = useState(currentStand.imageUrl);
  const [profileDescription, setProfileDescription] = useState(currentStand.description);
  const [profileSavedFeedback, setProfileSavedFeedback] = useState(false);

  useEffect(() => {
    setProfileName(currentStand.name);
    setProfileTagline(currentStand.tagline);
    setProfileLocation(currentStand.location);
    setProfileOwner(currentStand.ownerName);
    setProfilePhone(currentStand.phone);
    setProfileOpenTime(currentStand.openTime);
    setProfileCloseTime(currentStand.closeTime);
    setProfileManualOpen(currentStand.isManualOpen);
    setProfileImageUrl(currentStand.imageUrl);
    setProfileDescription(currentStand.description);
  }, [currentStand]);

  const handleToggleStandOpen = (nextOpen: boolean) => {
    if (currentStand.isManualOpen === nextOpen) return;
    onUpdateStand({
      ...currentStand,
      isManualOpen: nextOpen,
    });
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const updated: StandProfile = {
      ...currentStand,
      name: profileName,
      tagline: profileTagline,
      location: profileLocation,
      ownerName: profileOwner,
      phone: profilePhone,
      openTime: profileOpenTime,
      closeTime: profileCloseTime,
      isManualOpen: profileManualOpen,
      imageUrl: profileImageUrl,
      description: profileDescription,
    };
    onUpdateStand(updated);
    setProfileSavedFeedback(true);
    setTimeout(() => setProfileSavedFeedback(false), 3000);
  };

  // ==================== REPORTS & PROFIT RECAP STATE ====================
  const [reportFilterPreset, setReportFilterPreset] = useState<
    'today' | 'yesterday' | 'this_week' | 'last_week' | 'this_month' | 'last_month' | 'all'
  >('today');
  const [customStartDate, setCustomStartDate] = useState('');
  const [customEndDate, setCustomEndDate] = useState('');

  // Date ranges computation
  const filteredTransactions = useMemo(() => {
    const now = new Date('2026-11-04T12:00:00'); // Baseline aligned with current app time
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const oneDay = 24 * 3600 * 1000;

    return standTransactions.filter((tx) => {
      const txTime = new Date(tx.timestamp).getTime();

      if (customStartDate && customEndDate) {
        const start = new Date(customStartDate).getTime();
        const end = new Date(customEndDate).getTime() + oneDay;
        return txTime >= start && txTime <= end;
      }

      switch (reportFilterPreset) {
        case 'today':
          return txTime >= todayStart;
        case 'yesterday':
          return txTime >= todayStart - oneDay && txTime < todayStart;
        case 'this_week':
          return txTime >= todayStart - 6 * oneDay;
        case 'last_week':
          return txTime >= todayStart - 13 * oneDay && txTime < todayStart - 6 * oneDay;
        case 'this_month':
          return txTime >= todayStart - 30 * oneDay;
        case 'last_month':
          return txTime >= todayStart - 60 * oneDay && txTime < todayStart - 30 * oneDay;
        case 'all':
        default:
          return true;
      }
    });
  }, [standTransactions, reportFilterPreset, customStartDate, customEndDate]);

  const reportMetrics = useMemo(() => {
    const gross = filteredTransactions.reduce((acc, t) => acc + t.totalAmount, 0);
    const cost = filteredTransactions.reduce((acc, t) => acc + t.totalCost, 0);
    const profit = filteredTransactions.reduce((acc, t) => acc + t.totalProfit, 0);
    const count = filteredTransactions.length;
    const margin = gross > 0 ? ((profit / gross) * 100).toFixed(1) : '0';
    return { gross, cost, profit, count, margin };
  }, [filteredTransactions]);

  const getPresetLabel = () => {
    if (customStartDate && customEndDate) {
      return `${customStartDate} s/d ${customEndDate}`;
    }
    switch (reportFilterPreset) {
      case 'today':
        return 'Hari Ini (4 Nov 2026)';
      case 'yesterday':
        return 'Kemarin (3 Nov 2026)';
      case 'this_week':
        return 'Minggu Ini (7 Hari Terakhir)';
      case 'last_week':
        return 'Minggu Kemarin (Pekan Lalu)';
      case 'this_month':
        return 'Bulan Ini (November 2026)';
      case 'last_month':
        return 'Bulan Kemarin (Oktober 2026)';
      case 'all':
        return 'Semua Catatan Historis';
    }
  };

  const handleExportExcel = () => {
    exportProfitReportToExcel({
      stand: currentStand,
      transactions: filteredTransactions,
      dateRangeLabel: getPresetLabel(),
    });
  };

  // Review reply state
  const [replyInput, setReplyInput] = useState<{ [reviewId: string]: string }>({});

  return (
    <div className="space-y-6 pb-20">
      {/* Top Stand Banner & Fast Stats */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-xl overflow-hidden bg-slate-100 shrink-0 border border-slate-200">
            <img
              src={currentStand.imageUrl}
              alt={currentStand.name}
              referrerPolicy="no-referrer"
              onError={(e) => {
                e.currentTarget.src = '/src/assets/images/canteen_stall_food_1793782634627.jpg';
              }}
              className="w-full h-full object-cover"
            />
          </div>
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="font-display text-xl font-bold text-slate-900 tracking-tight">
                {currentStand.name}
              </h1>
              <span
                className={`text-[11px] font-bold px-2.5 py-0.5 rounded-md ${
                  currentStand.isManualOpen
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : 'bg-rose-50 text-rose-700 border border-rose-200'
                }`}
              >
                {currentStand.isManualOpen ? 'Stand Buka' : 'Stand Tutup'}
              </span>
            </div>
            <p className="text-xs text-slate-500 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-slate-400" />
                <span>{currentStand.location}</span>
              </span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 tabular-nums">
                <Clock className="w-3.5 h-3.5 text-slate-400" />
                <span>
                  {currentStand.openTime} - {currentStand.closeTime} WIB
                </span>
              </span>
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          {/* Instant Stand Open / Close Switch */}
          <div className="inline-flex items-center gap-1 p-1 bg-slate-100 border border-slate-200/80 rounded-xl shrink-0">
            <button
              type="button"
              onClick={() => handleToggleStandOpen(true)}
              className={`flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                currentStand.isManualOpen
                  ? 'bg-emerald-600 text-white shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Power className="w-3.5 h-3.5" />
              <span>Stand Buka</span>
            </button>
            <button
              type="button"
              onClick={() => handleToggleStandOpen(false)}
              className={`flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                !currentStand.isManualOpen
                  ? 'bg-rose-600 text-white shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Power className="w-3.5 h-3.5" />
              <span>Stand Tutup</span>
            </button>
          </div>

          {/* Quick Stat Chips */}
          <div className="flex items-center gap-4 bg-slate-50 border border-slate-200/80 rounded-xl p-3 text-xs">
            <div>
              <div className="text-slate-400 text-[11px]">Total Produk</div>
              <div className="font-bold text-slate-900 font-mono tabular-nums text-sm">
                {standProducts.length} Item
              </div>
            </div>
            <div className="h-6 w-px bg-slate-200" />
            <div>
              <div className="text-slate-400 text-[11px]">Omset Hari Ini</div>
              <div className="font-bold text-emerald-600 font-mono tabular-nums text-sm">
                Rp{' '}
                {standTransactions
                  .filter((t) => t.timestamp.startsWith('2026-11-04'))
                  .reduce((a, b) => a + b.totalAmount, 0)
                  .toLocaleString('id-ID')}
              </div>
            </div>
            <div className="h-6 w-px bg-slate-200" />
            <div>
              <div className="text-slate-400 text-[11px]">Rating Kantin</div>
              <div className="font-bold text-amber-500 font-mono tabular-nums text-sm flex items-center gap-1">
                <Star className="w-3.5 h-3.5 fill-amber-400" />
                <span>{currentStand.rating.toFixed(1)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Merchant Sub-Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 overflow-x-auto no-scrollbar">
        <button
          type="button"
          onClick={() => setActiveTab('pos')}
          className={`flex items-center gap-2 px-4 py-3 text-xs sm:text-sm transition-colors cursor-pointer whitespace-nowrap shrink-0 border-b-2 ${
            activeTab === 'pos'
              ? 'border-slate-900 text-slate-900 font-semibold'
              : 'border-transparent text-slate-500 hover:text-slate-900 font-medium'
          }`}
        >
          <ShoppingCart className="w-4 h-4" />
          <span>Kasir Instan (POS)</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('products')}
          className={`flex items-center gap-2 px-4 py-3 text-xs sm:text-sm transition-colors cursor-pointer whitespace-nowrap shrink-0 border-b-2 ${
            activeTab === 'products'
              ? 'border-slate-900 text-slate-900 font-semibold'
              : 'border-transparent text-slate-500 hover:text-slate-900 font-medium'
          }`}
        >
          <Package className="w-4 h-4" />
          <span>Dagangan & Stok</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('reports')}
          className={`flex items-center gap-2 px-4 py-3 text-xs sm:text-sm transition-colors cursor-pointer whitespace-nowrap shrink-0 border-b-2 ${
            activeTab === 'reports'
              ? 'border-slate-900 text-slate-900 font-semibold'
              : 'border-transparent text-slate-500 hover:text-slate-900 font-medium'
          }`}
        >
          <FileSpreadsheet className="w-4 h-4" />
          <span>Rekap Profit & Excel</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('stats')}
          className={`flex items-center gap-2 px-4 py-3 text-xs sm:text-sm transition-colors cursor-pointer whitespace-nowrap shrink-0 border-b-2 ${
            activeTab === 'stats'
              ? 'border-slate-900 text-slate-900 font-semibold'
              : 'border-transparent text-slate-500 hover:text-slate-900 font-medium'
          }`}
        >
          <BarChart3 className="w-4 h-4" />
          <span>Statistik</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('profile')}
          className={`flex items-center gap-2 px-4 py-3 text-xs sm:text-sm transition-colors cursor-pointer whitespace-nowrap shrink-0 border-b-2 ${
            activeTab === 'profile'
              ? 'border-slate-900 text-slate-900 font-semibold'
              : 'border-transparent text-slate-500 hover:text-slate-900 font-medium'
          }`}
        >
          <Store className="w-4 h-4" />
          <span>Profil & Jam Buka</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('reviews')}
          className={`flex items-center gap-2 px-4 py-3 text-xs sm:text-sm transition-colors cursor-pointer whitespace-nowrap shrink-0 border-b-2 ${
            activeTab === 'reviews'
              ? 'border-slate-900 text-slate-900 font-semibold'
              : 'border-transparent text-slate-500 hover:text-slate-900 font-medium'
          }`}
        >
          <MessageSquare className="w-4 h-4" />
          <span>Ulasan ({standReviews.length})</span>
        </button>
      </div>

      {/* =====================================================================
          TAB 1: KASIR INSTAN (QUICK CASHIER FOR PHYSICAL CANTEEN BUYERS)
         ===================================================================== */}
      {activeTab === 'pos' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column: Product Selection Grid */}
          <div className="lg:col-span-7 space-y-4">
            <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-base font-bold text-slate-900">
                    Pilih Menu Pembeli Fisik
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Klik item di bawah untuk menambahkan ke kasir. Stok akan langsung berkurang
                    secara real-time.
                  </p>
                </div>
                <div className="relative w-full sm:w-52 shrink-0">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Cari menu..."
                    value={posSearch}
                    onChange={(e) => setPosSearch(e.target.value)}
                    className="w-full pl-8.5 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:bg-white focus:border-slate-400 focus:ring-2 focus:ring-slate-900/10 focus:outline-hidden transition-all"
                  />
                </div>
              </div>

              {/* Product buttons list */}
              {standProducts.length === 0 ? (
                <div className="py-10 px-4 text-center bg-slate-50 border border-dashed border-slate-200 rounded-xl space-y-3">
                  <Package className="w-8 h-8 text-slate-400 mx-auto" />
                  <div className="space-y-1">
                    <div className="font-display text-sm font-bold text-slate-900">
                      Stand Anda Belum Memiliki Menu Produk
                    </div>
                    <p className="text-xs text-slate-500 max-w-sm mx-auto leading-relaxed">
                      Tambahkan menu makanan, minuman, atau kebutuhan sekolah terlebih dahulu agar
                      muncul di Kasir Instan dan Katalog Pembeli.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('products');
                      openAddProductModal();
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Tambah Produk Pertama</span>
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-1">
                  {standProducts
                    .filter((p) =>
                      posSearch ? p.name.toLowerCase().includes(posSearch.toLowerCase()) : true
                    )
                    .map((product) => {
                      const inCartQty = posCart[product.id] || 0;
                      const isOutOfStock = product.stock <= 0;

                      return (
                        <button
                          key={product.id}
                          type="button"
                          disabled={isOutOfStock}
                          onClick={() => handleAddToCart(product)}
                          className={`text-left p-3.5 rounded-xl border transition-all flex flex-col justify-between cursor-pointer relative ${
                            isOutOfStock
                              ? 'bg-slate-50 border-slate-200 opacity-50 cursor-not-allowed'
                              : inCartQty > 0
                              ? 'bg-amber-50/50 border-amber-400 ring-1 ring-amber-400 shadow-2xs'
                              : 'bg-white border-slate-200/90 hover:border-slate-300 hover:-translate-y-0.5 hover:shadow-sm'
                          }`}
                        >
                          {inCartQty > 0 && (
                            <span className="absolute -top-2 -right-2 bg-slate-900 text-white text-[11px] font-bold font-mono tabular-nums w-6 h-6 rounded-full flex items-center justify-center shadow-xs">
                              {inCartQty}
                            </span>
                          )}

                          <div className="space-y-1">
                            <span className="text-[11px] text-slate-500 font-medium block truncate">
                              {product.category}
                            </span>
                            <span className="text-xs font-bold text-slate-900 line-clamp-1">
                              {product.name}
                            </span>
                          </div>

                          <div className="pt-2.5 mt-2.5 border-t border-slate-100 flex items-center justify-between text-xs tabular-nums">
                            <span className="font-bold text-slate-900 font-mono">
                              Rp {product.price.toLocaleString('id-ID')}
                            </span>
                            <span
                              className={`text-[11px] font-mono font-medium ${
                                isOutOfStock
                                  ? 'text-rose-600'
                                  : product.stock <= 5
                                  ? 'text-amber-600'
                                  : 'text-slate-500'
                              }`}
                            >
                              Stok: {product.stock}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Active Order & Instant Checkout */}
          <div className="lg:col-span-5">
            <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs sticky top-20 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <Receipt className="w-5 h-5 text-slate-900" />
                  <h3 className="font-display font-bold text-sm text-slate-900">
                    Pesanan Kasir Aktif
                  </h3>
                </div>
                {Object.keys(posCart).length > 0 && (
                  <button
                    type="button"
                    onClick={() => setPosCart({})}
                    className="text-xs text-rose-600 hover:text-rose-700 font-semibold cursor-pointer"
                  >
                    Reset Order
                  </button>
                )}
              </div>

              {/* Order Items List */}
              <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1">
                {Object.keys(posCart).length === 0 ? (
                  <div className="py-8 text-center text-slate-400 text-xs">
                    Kasir siap. Klik salah satu menu di samping untuk mulai transaksi.
                  </div>
                ) : (
                  Object.entries(posCart).map(([productId, qty]) => {
                    const prod = standProducts.find((p) => p.id === productId);
                    if (!prod) return null;
                    const subtotal = prod.price * qty;

                    return (
                      <div
                        key={productId}
                        className="flex items-center justify-between p-3 bg-slate-50/80 border border-slate-200/80 rounded-xl text-xs gap-2"
                      >
                        <div className="space-y-0.5 min-w-0 flex-1">
                          <div className="font-semibold text-slate-900 truncate">{prod.name}</div>
                          <div className="text-[11px] text-slate-500 font-mono tabular-nums">
                            Rp {prod.price.toLocaleString('id-ID')}
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleUpdateCartQty(productId, qty - 1)}
                            className="w-6 h-6 rounded-lg bg-white border border-slate-200 flex items-center justify-center font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
                          >
                            -
                          </button>
                          <span className="w-5 text-center font-bold font-mono tabular-nums text-slate-900">
                            {qty}
                          </span>
                          <button
                            type="button"
                            disabled={qty >= prod.stock}
                            onClick={() => handleUpdateCartQty(productId, qty + 1)}
                            className="w-6 h-6 rounded-lg bg-white border border-slate-200 flex items-center justify-center font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                          >
                            +
                          </button>
                        </div>

                        <div className="text-right font-bold font-mono tabular-nums text-slate-900 shrink-0 min-w-[78px]">
                          Rp {subtotal.toLocaleString('id-ID')}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Total & Profit Calculation */}
              <div className="pt-3 border-t border-slate-100 space-y-3">
                <div className="flex items-center justify-between gap-3 text-xs text-slate-600">
                  <span>Nama Pembeli:</span>
                  <input
                    type="text"
                    value={posBuyerName}
                    onChange={(e) => setPosBuyerName(e.target.value)}
                    className="text-xs py-1.5 px-2.5 bg-slate-50 border border-slate-200 rounded-lg text-right text-slate-900 font-medium focus:bg-white focus:border-slate-400 focus:ring-2 focus:ring-slate-900/10 focus:outline-hidden"
                    placeholder="Nama siswa/guru..."
                  />
                </div>

                <div className="flex items-center justify-between gap-2 text-xs text-slate-600">
                  <span>Metode Bayar:</span>
                  <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-xl">
                    {(['Tunai', 'QRIS Kantin', 'Kasir Cepat'] as const).map((method) => (
                      <button
                        key={method}
                        type="button"
                        onClick={() => setPosPaymentMethod(method)}
                        className={`px-2.5 py-1 text-[11px] font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                          posPaymentMethod === method
                            ? 'bg-white text-slate-900 shadow-2xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {method}
                      </button>
                    ))}
                  </div>
                </div>

                {posPaymentMethod === 'Tunai' && (
                  <div className="space-y-2 bg-slate-50/80 p-3.5 rounded-xl border border-slate-200/80">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-600 font-medium">Uang Tunai Diterima:</span>
                      <div className="flex items-center gap-1.5 font-mono">
                        <span className="text-slate-400">Rp</span>
                        <input
                          type="number"
                          value={posCashPaid || ''}
                          onChange={(e) => setPosCashPaid(Number(e.target.value))}
                          placeholder={cartTotalAmount.toString()}
                          className="w-28 text-right py-1.5 px-2.5 text-xs font-bold bg-white border border-slate-200 rounded-lg text-slate-900 tabular-nums focus:border-slate-400 focus:ring-2 focus:ring-slate-900/10 focus:outline-hidden"
                        />
                      </div>
                    </div>

                    {/* Quick Cash Presets */}
                    <div className="flex flex-wrap items-center gap-1.5 justify-end">
                      {[10000, 20000, 50000, 100000].map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setPosCashPaid(preset)}
                          className="px-2 py-1 text-[11px] font-mono bg-white border border-slate-200 rounded-lg text-slate-700 hover:bg-slate-100 cursor-pointer"
                        >
                          {preset / 1000}k
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => setPosCashPaid(cartTotalAmount)}
                        className="px-2.5 py-1 text-[11px] font-semibold bg-slate-900 text-white rounded-lg cursor-pointer hover:bg-slate-800"
                      >
                        Pas
                      </button>
                    </div>

                    <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-200/80 font-semibold">
                      <span className="text-slate-600">Kembalian:</span>
                      <span className="text-emerald-700 font-mono tabular-nums text-sm">
                        Rp {cartChange.toLocaleString('id-ID')}
                      </span>
                    </div>
                  </div>
                )}

                {/* Grand Total Row */}
                <div className="flex items-center justify-between pt-2 tabular-nums">
                  <div>
                    <span className="text-[11px] font-medium text-slate-500 block">
                      Total Harga
                    </span>
                    <span className="font-display text-xl font-bold text-slate-900 font-mono">
                      Rp {cartTotalAmount.toLocaleString('id-ID')}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-[11px] text-emerald-600 font-semibold block">
                      Estimasi Laba Bersih
                    </span>
                    <span className="text-sm font-bold text-emerald-700 font-mono">
                      +Rp {(cartTotalAmount - cartTotalCost).toLocaleString('id-ID')}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={Object.keys(posCart).length === 0}
                  onClick={handleCompleteTransaction}
                  className="w-full py-3 text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed rounded-xl transition-colors cursor-pointer flex items-center justify-center gap-2 shadow-2xs"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Selesaikan & Cetak Struk</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 2: MANAJEMEN DAGANGAN LENGKAP (CRUD PRODUK & STOK)
         ===================================================================== */}
      {activeTab === 'products' && (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-base font-bold text-slate-900">
                Manajemen Dagangan & Stok
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Kelola nama produk, sub-judul, deskripsi, harga jual, harga modal, dan atur stok
                aktual secara instan.
              </p>
            </div>
            <button
              type="button"
              onClick={openAddProductModal}
              className="flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-xl transition-colors cursor-pointer shrink-0 shadow-2xs"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Produk Baru</span>
            </button>
          </div>

          {/* Products Table */}
          <div className="bg-white border border-slate-200/90 rounded-2xl overflow-hidden shadow-2xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50/80 border-b border-slate-200 text-slate-500 font-semibold text-[11px]">
                  <tr>
                    <th className="py-3 px-4">Menu & Sub-Judul</th>
                    <th className="py-3 px-4">Kategori</th>
                    <th className="py-3 px-4">Harga Jual</th>
                    <th className="py-3 px-4">Harga Modal</th>
                    <th className="py-3 px-4">Laba/Item</th>
                    <th className="py-3 px-4">Stok Aktual</th>
                    <th className="py-3 px-4 text-center">Atur Stok Cepat</th>
                    <th className="py-3 px-4 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 tabular-nums">
                  {standProducts.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-12 text-center text-slate-400 text-xs">
                        Belum ada produk di stand ini. Klik tombol{' '}
                        <span className="font-semibold text-slate-700">"Tambah Produk Baru"</span>{' '}
                        di atas untuk mulai menambahkan menu dagangan Anda.
                      </td>
                    </tr>
                  ) : (
                    standProducts.map((prod) => {
                      const profitPerItem = prod.price - prod.costPrice;

                      return (
                        <tr key={prod.id} className="hover:bg-slate-50/70 transition-colors">
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-3">
                              <img
                                src={prod.imageUrl}
                                alt={prod.name}
                                referrerPolicy="no-referrer"
                                onError={(e) => {
                                  e.currentTarget.src =
                                    '/src/assets/images/dish_soto_ayam_1793782634189.jpg';
                                }}
                                className="w-10 h-10 rounded-lg object-cover bg-slate-100 shrink-0 border border-slate-200"
                              />
                              <div>
                                <div className="font-semibold text-slate-900">{prod.name}</div>
                                <div className="text-[11px] text-slate-500">{prod.subtitle}</div>
                              </div>
                            </div>
                          </td>
                          <td className="py-3 px-4 text-slate-600 font-medium">{prod.category}</td>
                          <td className="py-3 px-4 font-bold font-mono text-slate-900">
                            Rp {prod.price.toLocaleString('id-ID')}
                          </td>
                          <td className="py-3 px-4 font-mono text-slate-500">
                            Rp {prod.costPrice.toLocaleString('id-ID')}
                          </td>
                          <td className="py-3 px-4 font-bold font-mono text-emerald-600">
                            +Rp {profitPerItem.toLocaleString('id-ID')}
                          </td>
                          <td className="py-3 px-4">
                            <span
                              className={`font-mono font-bold text-[11px] px-2.5 py-1 rounded-lg inline-block ${
                                prod.stock === 0
                                  ? 'bg-rose-50 text-rose-700 border border-rose-200'
                                  : prod.stock <= 5
                                  ? 'bg-amber-50 text-amber-700 border border-amber-200'
                                  : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              }`}
                            >
                              {prod.stock} unit
                            </span>
                          </td>
                          {/* Quick stock adjustments */}
                          <td className="py-3 px-4 text-center">
                            <div className="inline-flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
                              <button
                                type="button"
                                onClick={() => onAdjustStock(prod.id, -1)}
                                disabled={prod.stock === 0}
                                className="w-7 h-7 rounded-lg bg-white text-slate-700 font-bold hover:bg-slate-200 disabled:opacity-40 text-xs cursor-pointer"
                                title="Kurangi 1"
                              >
                                -1
                              </button>
                              <button
                                type="button"
                                onClick={() => onAdjustStock(prod.id, +1)}
                                className="w-7 h-7 rounded-lg bg-white text-slate-700 font-bold hover:bg-slate-200 text-xs cursor-pointer"
                                title="Tambah 1"
                              >
                                +1
                              </button>
                              <button
                                type="button"
                                onClick={() => onAdjustStock(prod.id, +5)}
                                className="w-7 h-7 rounded-lg bg-white text-slate-700 font-bold hover:bg-slate-200 text-xs cursor-pointer"
                                title="Tambah 5"
                              >
                                +5
                              </button>
                              <button
                                type="button"
                                onClick={() => onSetExactStock(prod.id, 0)}
                                className="px-2 h-7 rounded-lg bg-rose-100 text-rose-700 font-semibold hover:bg-rose-200 text-[11px] cursor-pointer"
                                title="Set Stok Habis"
                              >
                                Habis
                              </button>
                            </div>
                          </td>
                          {/* Edit & Delete */}
                          <td className="py-3 px-4 text-right">
                            {confirmDeleteId === prod.id ? (
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => {
                                    onDeleteProduct(prod.id);
                                    setConfirmDeleteId(null);
                                  }}
                                  className="px-2.5 py-1 text-[11px] font-semibold bg-rose-600 text-white rounded-lg hover:bg-rose-700 cursor-pointer"
                                >
                                  Hapus
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(null)}
                                  className="px-2 py-1 text-[11px] font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                                >
                                  Batal
                                </button>
                              </div>
                            ) : (
                              <div className="flex items-center justify-end gap-1">
                                <button
                                  type="button"
                                  onClick={() => openEditProductModal(prod)}
                                  className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                                  title="Edit Produk"
                                >
                                  <Edit2 className="w-4 h-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(prod.id)}
                                  className="p-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                                  title="Hapus Produk"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 3: REKAP PROFIT & LAPORAN FLEKSIBEL (EXCEL & PRINT)
         ===================================================================== */}
      {activeTab === 'reports' && (
        <div className="space-y-6">
          {/* Filter Bar & Export Actions */}
          <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-base font-bold text-slate-900">
                  Rekap Profit & Laporan Keuangan Fleksibel
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Akses laporan keuntungan minggu kemarin, bulan kemarin, atau rentang waktu bebas.
                  Download dalam format Excel (.xlsx) atau cetak nota laporan.
                </p>
              </div>

              {/* Action Buttons: Excel & Print */}
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleExportExcel}
                  className="flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-emerald-800 bg-emerald-100 hover:bg-emerald-200 border border-emerald-300 rounded-xl transition-colors cursor-pointer"
                >
                  <FileSpreadsheet className="w-4 h-4 text-emerald-700" />
                  <span>Download Excel (.xlsx)</span>
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-xl transition-colors cursor-pointer"
                >
                  <Printer className="w-4 h-4 text-slate-700" />
                  <span>Cetak Laporan</span>
                </button>
              </div>
            </div>

            {/* Presets and Custom Date Range */}
            <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-slate-500 mr-1 flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5" /> Periode:
              </span>

              {[
                { key: 'today', label: 'Hari Ini' },
                { key: 'yesterday', label: 'Kemarin' },
                { key: 'this_week', label: 'Minggu Ini' },
                { key: 'last_week', label: 'Minggu Kemarin' },
                { key: 'this_month', label: 'Bulan Ini' },
                { key: 'last_month', label: 'Bulan Kemarin' },
                { key: 'all', label: 'Semua Historis' },
              ].map((preset) => (
                <button
                  key={preset.key}
                  type="button"
                  onClick={() => {
                    setCustomStartDate('');
                    setCustomEndDate('');
                    setReportFilterPreset(preset.key as any);
                  }}
                  className={`px-3 py-1.5 text-xs font-medium rounded-xl transition-colors cursor-pointer whitespace-nowrap ${
                    reportFilterPreset === preset.key && !customStartDate
                      ? 'bg-slate-900 text-white shadow-2xs'
                      : 'bg-slate-50 text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  {preset.label}
                </button>
              ))}

              <div className="flex items-center gap-2 ml-auto text-xs">
                <span className="text-slate-500">Custom:</span>
                <input
                  type="date"
                  value={customStartDate}
                  onChange={(e) => setCustomStartDate(e.target.value)}
                  className="px-2.5 py-1.5 border border-slate-200 rounded-xl text-xs bg-slate-50 focus:bg-white focus:border-slate-400 focus:outline-hidden"
                />
                <span className="text-slate-400">-</span>
                <input
                  type="date"
                  value={customEndDate}
                  onChange={(e) => setCustomEndDate(e.target.value)}
                  className="px-2.5 py-1.5 border border-slate-200 rounded-xl text-xs bg-slate-50 focus:bg-white focus:border-slate-400 focus:outline-hidden"
                />
              </div>
            </div>
          </div>

          {/* KPI Stat Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 tabular-nums">
            <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs space-y-1.5">
              <span className="text-xs font-medium text-slate-500">Total Pendapatan (Omset)</span>
              <div className="font-display text-xl font-bold text-slate-900 font-mono">
                Rp {reportMetrics.gross.toLocaleString('id-ID')}
              </div>
              <span className="text-[11px] text-slate-400 block">{getPresetLabel()}</span>
            </div>

            <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs space-y-1.5">
              <span className="text-xs font-medium text-slate-500">Total Modal (HPP)</span>
              <div className="font-display text-xl font-bold text-slate-700 font-mono">
                Rp {reportMetrics.cost.toLocaleString('id-ID')}
              </div>
              <span className="text-[11px] text-slate-400 block">Biaya bahan & modal</span>
            </div>

            <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs space-y-1.5">
              <span className="text-xs font-medium text-emerald-700">Laba Bersih (Net Profit)</span>
              <div className="font-display text-xl font-bold text-emerald-600 font-mono">
                Rp {reportMetrics.profit.toLocaleString('id-ID')}
              </div>
              <span className="text-[11px] text-emerald-700/80 font-semibold block">
                Margin Keuntungan {reportMetrics.margin}%
              </span>
            </div>

            <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs space-y-1.5">
              <span className="text-xs font-medium text-slate-500">Volume Transaksi</span>
              <div className="font-display text-xl font-bold text-slate-900 font-mono">
                {reportMetrics.count} Struk
              </div>
              <span className="text-[11px] text-slate-400 block">
                Rata-rata: Rp{' '}
                {reportMetrics.count > 0
                  ? Math.round(reportMetrics.gross / reportMetrics.count).toLocaleString('id-ID')
                  : 0}
              </span>
            </div>
          </div>

          {/* Transactions Detailed Ledger Table */}
          <div className="bg-white border border-slate-200/90 rounded-2xl overflow-hidden shadow-2xs">
            <div className="p-5 pb-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-sm font-bold text-slate-900">
                Rincian Transaksi Terbuku ({filteredTransactions.length})
              </h3>
              <span className="text-xs text-slate-500">
                Disusun urut waktu terbaru untuk memudahkan audit
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50/80 border-b border-slate-200 text-slate-500 font-semibold text-[11px]">
                  <tr>
                    <th className="py-3 px-4">No. Invoice</th>
                    <th className="py-3 px-4">Tanggal & Waktu</th>
                    <th className="py-3 px-4">Pembeli</th>
                    <th className="py-3 px-4">Rincian Menu</th>
                    <th className="py-3 px-4">Metode Bayar</th>
                    <th className="py-3 px-4">Omset</th>
                    <th className="py-3 px-4">Laba Bersih</th>
                    <th className="py-3 px-4 text-right">Struk</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 tabular-nums">
                  {filteredTransactions.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-10 text-center text-slate-400">
                        Tidak ada transaksi pada periode yang dipilih ({getPresetLabel()}).
                      </td>
                    </tr>
                  ) : (
                    filteredTransactions.map((tx) => (
                      <tr key={tx.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3 px-4 font-mono font-bold text-slate-800">
                          {tx.invoiceNumber}
                        </td>
                        <td className="py-3 px-4 text-slate-600">
                          {new Date(tx.timestamp).toLocaleString('id-ID', {
                            day: '2-digit',
                            month: 'short',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </td>
                        <td className="py-3 px-4 font-medium text-slate-800">
                          {tx.buyerName || 'Pembeli Fisik'}
                        </td>
                        <td className="py-3 px-4 text-slate-600 max-w-[220px] truncate">
                          {tx.items.map((i) => `${i.productName} (${i.quantity}x)`).join(', ')}
                        </td>
                        <td className="py-3 px-4">
                          <span className="font-semibold text-slate-700 bg-slate-100 px-2.5 py-1 rounded-lg text-[11px]">
                            {tx.paymentMethod}
                          </span>
                        </td>
                        <td className="py-3 px-4 font-mono font-bold text-slate-900">
                          Rp {tx.totalAmount.toLocaleString('id-ID')}
                        </td>
                        <td className="py-3 px-4 font-mono font-bold text-emerald-600">
                          +Rp {tx.totalProfit.toLocaleString('id-ID')}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => onOpenReceipt(tx)}
                            className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                            title="Cetak Ulang Struk"
                          >
                            <Printer className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 4: STATISTIK & ANALISIS PENJUALAN
         ===================================================================== */}
      {activeTab === 'stats' && (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs">
            <h2 className="font-display text-base font-bold text-slate-900">
              Analisis Performa Dagangan Stand
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Informasi produk terlaris, kontribusi profit, dan pola jam ramai kantin sekolah.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Top Selling Products */}
            <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs space-y-4">
              <h3 className="font-display text-sm font-bold text-slate-900 flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-slate-700" />
                <span>Peringkat Menu Terlaris (Top Sellers)</span>
              </h3>

              {standProducts.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-400">
                  Belum ada data penjualan produk.
                </div>
              ) : (
                <div className="space-y-3.5 tabular-nums">
                  {[...standProducts]
                    .sort((a, b) => (b.totalSold || 0) - (a.totalSold || 0))
                    .slice(0, 5)
                    .map((p, idx) => {
                      const maxSold = Math.max(...standProducts.map((x) => x.totalSold || 1));
                      const percentage = Math.round(((p.totalSold || 0) / maxSold) * 100);

                      return (
                        <div key={p.id} className="space-y-1.5 text-xs">
                          <div className="flex justify-between items-center gap-2">
                            <span className="font-semibold text-slate-800 truncate">
                              {idx + 1}. {p.name}
                            </span>
                            <span className="font-mono text-slate-500 shrink-0">
                              {p.totalSold} porsi terjual
                            </span>
                          </div>
                          <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                            <div
                              className="bg-slate-900 h-full rounded-full transition-all duration-300"
                              style={{ width: `${percentage}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                </div>
              )}
            </div>

            {/* School Break Peak Hours Distribution */}
            <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs space-y-4">
              <h3 className="font-display text-sm font-bold text-slate-900 flex items-center gap-2">
                <Clock className="w-4 h-4 text-slate-700" />
                <span>Pola Jam Ramai Istirahat Sekolah</span>
              </h3>

              <div className="space-y-3 text-xs">
                <div className="p-3.5 bg-amber-50/80 border border-amber-200/80 rounded-xl space-y-1">
                  <div className="font-semibold text-amber-950 flex flex-wrap justify-between gap-1">
                    <span>Istirahat 1 (09:30 - 10:00 WIB)</span>
                    <span className="font-mono text-[11px]">Camilan & Minuman</span>
                  </div>
                  <p className="text-[11px] text-amber-800 leading-relaxed">
                    Siswa berbondong-bondong membeli minuman dingin dan gorengan hangat. Siapkan
                    stok minuman dingin dalam kondisi siap ambil.
                  </p>
                </div>

                <div className="p-3.5 bg-emerald-50/80 border border-emerald-200/80 rounded-xl space-y-1">
                  <div className="font-semibold text-emerald-950 flex flex-wrap justify-between gap-1">
                    <span>Istirahat 2 / Dzuhur (12:00 - 12:45 WIB)</span>
                    <span className="font-mono text-[11px]">Makanan Berat</span>
                  </div>
                  <p className="text-[11px] text-emerald-800 leading-relaxed">
                    Siswa dan dewan guru memesan nasi, soto, dan makan siang lengkap. Pastikan nasi
                    hangat dan lauk siap plating cepat.
                  </p>
                </div>

                <div className="p-3.5 bg-slate-50 border border-slate-200/80 rounded-xl space-y-1">
                  <div className="font-semibold text-slate-900 flex flex-wrap justify-between gap-1">
                    <span>Pulang Sekolah (15:00 - 15:30 WIB)</span>
                    <span className="font-mono text-[11px]">Camilan Pulang & Ekskul</span>
                  </div>
                  <p className="text-[11px] text-slate-600 leading-relaxed">
                    Pesanan dari siswa ekstrakurikuler (futsal, pramuka, OSIS). Waktu rekap kasir
                    dan tutup stand harian.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 5: PROFIL TOKO & JAM OPERASIONAL BUKA - TUTUP
         ===================================================================== */}
      {activeTab === 'profile' && (
        <form
          onSubmit={handleSaveProfile}
          className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-2xs space-y-6"
        >
          <div>
            <h2 className="font-display text-base font-bold text-slate-900">
              Pengaturan Profil Toko & Jam Operasional
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Ubah foto tempat jualan, lokasi stand, serta atur jam buka & tutup (Time Open & Close)
              yang terlihat oleh pembeli secara real-time.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs">
            {/* Stand Name */}
            <div>
              <label className="font-semibold text-slate-700 block mb-1.5">
                Nama Stand / Toko
              </label>
              <input
                type="text"
                value={profileName}
                onChange={(e) => setProfileName(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:border-slate-400 focus:ring-2 focus:ring-slate-900/10 focus:outline-hidden transition-all"
              />
            </div>

            {/* Tagline */}
            <div>
              <label className="font-semibold text-slate-700 block mb-1.5">
                Tagline / Slogan Stand
              </label>
              <input
                type="text"
                value={profileTagline}
                onChange={(e) => setProfileTagline(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:border-slate-400 focus:ring-2 focus:ring-slate-900/10 focus:outline-hidden transition-all"
              />
            </div>

            {/* Location */}
            <div>
              <label className="font-semibold text-slate-700 block mb-1.5">
                Lokasi Fisik di Kantin Sekolah
              </label>
              <input
                type="text"
                value={profileLocation}
                onChange={(e) => setProfileLocation(e.target.value)}
                placeholder="Contoh: Kantin Timur Stand No. 01 (Sebelah Taman)"
                required
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:border-slate-400 focus:ring-2 focus:ring-slate-900/10 focus:outline-hidden transition-all"
              />
            </div>

            {/* Owner Name & Phone */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-semibold text-slate-700 block mb-1.5">
                  Nama Pemilik
                </label>
                <input
                  type="text"
                  value={profileOwner}
                  onChange={(e) => setProfileOwner(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:border-slate-400 focus:ring-2 focus:ring-slate-900/10 focus:outline-hidden transition-all"
                />
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1.5">
                  No. WhatsApp/Telp
                </label>
                <input
                  type="text"
                  value={profilePhone}
                  onChange={(e) => setProfilePhone(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:border-slate-400 focus:ring-2 focus:ring-slate-900/10 focus:outline-hidden transition-all"
                />
              </div>
            </div>

            {/* Operational Hours (Time Open & Close) */}
            <div className="p-4 bg-slate-50/80 border border-slate-200/80 rounded-xl space-y-3">
              <div className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-slate-700" />
                <span>Jam Operasional (Time Open & Close)</span>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] text-slate-600 block mb-1">Jam Buka (Open)</label>
                  <input
                    type="time"
                    value={profileOpenTime}
                    onChange={(e) => setProfileOpenTime(e.target.value)}
                    required
                    className="w-full p-2.5 bg-white border border-slate-200 rounded-xl text-slate-900 font-mono tabular-nums font-semibold focus:border-slate-400 focus:ring-2 focus:ring-slate-900/10 focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-slate-600 block mb-1">Jam Tutup (Close)</label>
                  <input
                    type="time"
                    value={profileCloseTime}
                    onChange={(e) => setProfileCloseTime(e.target.value)}
                    required
                    className="w-full p-2.5 bg-white border border-slate-200 rounded-xl text-slate-900 font-mono tabular-nums font-semibold focus:border-slate-400 focus:ring-2 focus:ring-slate-900/10 focus:outline-hidden"
                  />
                </div>
              </div>
            </div>

            {/* Manual Status Toggle */}
            <div className="p-4 bg-slate-50/80 border border-slate-200/80 rounded-xl space-y-2">
              <div className="text-xs font-bold text-slate-900">Status Operasional Manual</div>
              <p className="text-[11px] text-slate-500 leading-relaxed">
                Gunakan jika ingin menutup stan lebih awal saat stok habis atau sedang istirahat
                darurat.
              </p>
              <label className="flex items-center gap-2 pt-1 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={profileManualOpen}
                  onChange={(e) => setProfileManualOpen(e.target.checked)}
                  className="w-4 h-4 rounded text-slate-900 focus:ring-0 border-slate-300 cursor-pointer"
                />
                <span className="text-xs font-semibold text-slate-800">
                  {profileManualOpen
                    ? 'Stand Aktif / Buka Sesuai Jadwal'
                    : 'Tutup Sementara (Override Tutup)'}
                </span>
              </label>
            </div>
          </div>

          {/* Image URL / Selection */}
          <div className="space-y-2 text-xs">
            <label className="font-semibold text-slate-700 block">
              Foto Tempat Jualan / Stand Kantin
            </label>
            <div className="flex flex-col sm:flex-row sm:items-center gap-4">
              <img
                src={profileImageUrl}
                alt="Stand Preview"
                referrerPolicy="no-referrer"
                onError={(e) => {
                  e.currentTarget.src = '/src/assets/images/canteen_stall_food_1793782634627.jpg';
                }}
                className="w-20 h-20 rounded-xl object-cover bg-slate-100 border border-slate-200 shrink-0"
              />
              <div className="flex-1 space-y-2">
                <input
                  type="text"
                  value={profileImageUrl}
                  onChange={(e) => setProfileImageUrl(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:bg-white focus:border-slate-400 focus:ring-2 focus:ring-slate-900/10 focus:outline-hidden transition-all"
                  placeholder="URL Foto Stand..."
                />
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setProfileImageUrl('/src/assets/images/canteen_stall_food_1793782634627.jpg')
                    }
                    className="text-[11px] font-medium text-slate-700 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
                  >
                    Foto Stand Kantin Modern
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setProfileImageUrl(
                        '/src/assets/images/bizcenter_stationery_1793782634542.jpg'
                      )
                    }
                    className="text-[11px] font-medium text-slate-700 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
                  >
                    Foto Bisnis Center
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Description */}
          <div className="text-xs">
            <label className="font-semibold text-slate-700 block mb-1.5">
              Deskripsi Singkat Stand
            </label>
            <textarea
              rows={3}
              value={profileDescription}
              onChange={(e) => setProfileDescription(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 resize-none focus:bg-white focus:border-slate-400 focus:ring-2 focus:ring-slate-900/10 focus:outline-hidden transition-all"
            />
          </div>

          {profileSavedFeedback && (
            <div className="text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 p-3 rounded-xl flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>Profil toko dan jam operasional berhasil diperbarui!</span>
            </div>
          )}

          <button
            type="submit"
            className="px-6 py-2.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-xl transition-colors cursor-pointer shadow-2xs"
          >
            Simpan Perubahan Profil Stand
          </button>
        </form>
      )}

      {/* =====================================================================
          TAB 6: ULASAN SISWA & RATING (WITH PROFANITY FILTER MONITOR)
         ===================================================================== */}
      {activeTab === 'reviews' && (
        <div className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-2xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div>
              <h2 className="font-display text-base font-bold text-slate-900">
                Ulasan & Rating Makanan Siswa
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Semua ulasan dari siswa dan guru telah disaring secara otomatis dengan filter kata
                kasar sekolah.
              </p>
            </div>
            <div className="flex items-center gap-1.5 font-bold text-amber-500 text-sm font-mono tabular-nums">
              <Star className="w-4 h-4 fill-amber-400" />
              <span>{currentStand.rating.toFixed(1)} / 5.0</span>
              <span className="text-slate-400 font-normal text-xs">
                ({standReviews.length} ulasan)
              </span>
            </div>
          </div>

          {standReviews.length === 0 ? (
            <div className="py-12 text-center text-slate-400 text-xs">
              Belum ada ulasan untuk stand ini.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {standReviews.map((rev) => (
                <div key={rev.id} className="py-4 first:pt-1 last:pb-1 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs">
                      <span className="font-bold text-slate-900">{rev.buyerName}</span>
                      <span className="text-[11px] text-slate-500"> · {rev.buyerGrade}</span>
                      <span className="text-[11px] text-slate-400">
                        {' '}
                        · Menu: <strong className="text-slate-700">{rev.productName}</strong>
                      </span>
                    </div>
                    <div className="flex items-center gap-0.5 text-amber-500">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          className={`w-3.5 h-3.5 ${
                            i < rev.rating ? 'fill-amber-400' : 'text-slate-300'
                          }`}
                        />
                      ))}
                    </div>
                  </div>

                  <p className="text-xs text-slate-700 leading-relaxed">{rev.comment}</p>

                  {/* Merchant Reply Section */}
                  {rev.replyFromMerchant ? (
                    <div className="mt-2 pl-3.5 border-l-2 border-slate-300 text-xs text-slate-600 bg-slate-50 p-3 rounded-r-xl">
                      <span className="font-semibold text-slate-900">Respon Kamu: </span>
                      {rev.replyFromMerchant}
                    </div>
                  ) : (
                    <div className="pt-1 flex items-center gap-2">
                      <input
                        type="text"
                        placeholder="Tulis respon untuk siswa..."
                        value={replyInput[rev.id] || ''}
                        onChange={(e) =>
                          setReplyInput({ ...replyInput, [rev.id]: e.target.value })
                        }
                        className="flex-1 text-xs px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:bg-white focus:border-slate-400 focus:ring-2 focus:ring-slate-900/10 focus:outline-hidden"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (replyInput[rev.id]?.trim()) {
                            onReplyReview(rev.id, replyInput[rev.id].trim());
                          }
                        }}
                        className="px-4 py-2 text-xs font-semibold bg-slate-900 text-white hover:bg-slate-800 rounded-xl transition-colors cursor-pointer whitespace-nowrap"
                      >
                        Balas
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* =====================================================================
          PRODUCT ADD/EDIT MODAL
         ===================================================================== */}
      {isProductModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto"
          onClick={() => setIsProductModalOpen(false)}
        >
          <div
            className="bg-white border border-slate-200 rounded-2xl shadow-2xl max-w-lg w-full max-h-[90vh] flex flex-col overflow-hidden my-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/80">
              <h3 className="font-display font-bold text-sm text-slate-900">
                {editingProduct ? 'Edit Produk Dagangan' : 'Tambah Produk Dagangan Baru'}
              </h3>
              <button
                type="button"
                onClick={() => setIsProductModalOpen(false)}
                aria-label="Tutup modal produk"
                className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 rounded-lg transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form
              onSubmit={handleSaveProductForm}
              className="p-6 overflow-y-auto space-y-4 text-xs"
            >
              <div>
                <label className="font-semibold text-slate-700 block mb-1.5">
                  Nama Produk (Judul)
                </label>
                <input
                  type="text"
                  placeholder="Contoh: Nasi Bakar Cakalang Pedas"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  required
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 font-medium focus:bg-white focus:border-slate-400 focus:ring-2 focus:ring-slate-900/10 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1.5">Sub-Judul</label>
                <input
                  type="text"
                  placeholder="Contoh: Aroma Kemangi Wangi + Sambal Mantap"
                  value={formSubtitle}
                  onChange={(e) => setFormSubtitle(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:border-slate-400 focus:ring-2 focus:ring-slate-900/10 focus:outline-hidden"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1.5">Kategori</label>
                  <select
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value as any)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:border-slate-400 focus:ring-2 focus:ring-slate-900/10 focus:outline-hidden cursor-pointer"
                  >
                    <option value="Makanan Berat">Makanan Berat</option>
                    <option value="Snack & Camilan">Snack & Camilan</option>
                    <option value="Minuman Dingin">Minuman Dingin</option>
                    <option value="ATK & Keperluan Sekolah">ATK & Keperluan Sekolah</option>
                  </select>
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1.5">
                    Stok Aktual Saat Ini
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={formStock}
                    onChange={(e) => setFormStock(Number(e.target.value))}
                    required
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 font-mono tabular-nums font-bold focus:bg-white focus:border-slate-400 focus:ring-2 focus:ring-slate-900/10 focus:outline-hidden"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1.5">
                    Harga Jual (Rupiah)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={500}
                    value={formPrice}
                    onChange={(e) => setFormPrice(Number(e.target.value))}
                    required
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 font-mono tabular-nums font-bold focus:bg-white focus:border-slate-400 focus:ring-2 focus:ring-slate-900/10 focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1.5">
                    Harga Modal / HPP
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={500}
                    value={formCostPrice}
                    onChange={(e) => setFormCostPrice(Number(e.target.value))}
                    required
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 font-mono tabular-nums focus:bg-white focus:border-slate-400 focus:ring-2 focus:ring-slate-900/10 focus:outline-hidden"
                  />
                </div>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1.5">
                  Deskripsi Lengkap
                </label>
                <textarea
                  rows={2}
                  placeholder="Kandungan gizi, komposisi, atau catatan porsi..."
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 resize-none focus:bg-white focus:border-slate-400 focus:ring-2 focus:ring-slate-900/10 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1.5">
                  Foto Menu Produk
                </label>
                <div className="flex flex-wrap gap-2">
                  <input
                    type="text"
                    value={formImageUrl}
                    onChange={(e) => setFormImageUrl(e.target.value)}
                    placeholder="URL gambar..."
                    className="flex-1 min-w-[180px] px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:bg-white focus:border-slate-400 focus:ring-2 focus:ring-slate-900/10 focus:outline-hidden"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setFormImageUrl('/src/assets/images/dish_soto_ayam_1793782634189.jpg')
                    }
                    className="px-3 py-2 bg-slate-100 rounded-xl text-[11px] font-medium text-slate-700 hover:bg-slate-200 cursor-pointer"
                  >
                    Preset Makanan
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setFormImageUrl('/src/assets/images/drink_ice_tea_boba_1793782634393.jpg')
                    }
                    className="px-3 py-2 bg-slate-100 rounded-xl text-[11px] font-medium text-slate-700 hover:bg-slate-200 cursor-pointer"
                  >
                    Preset Minuman
                  </button>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsProductModalOpen(false)}
                  className="py-2.5 px-4 bg-slate-100 text-slate-700 font-semibold rounded-xl hover:bg-slate-200 cursor-pointer transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="py-2.5 px-5 bg-slate-900 text-white font-semibold rounded-xl hover:bg-slate-800 cursor-pointer transition-colors shadow-2xs"
                >
                  {editingProduct ? 'Simpan Perubahan' : 'Tambahkan Produk'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
