export type UserRole = 'buyer' | 'merchant';

export interface AuthUser {
  id: string;
  username: string;
  fullName: string;
  role: UserRole;
  standId?: string;
  gradeOrTitle?: string;
  isGuest?: boolean;
}

export interface StandProfile {
  id: string;
  name: string;
  tagline: string;
  category: 'Makanan & Minuman' | 'Minuman & Snack' | 'Bisnis Center & ATK' | 'Kantin Sehat';
  ownerName: string;
  phone: string;
  location: string; // e.g. "Kantin Timur Stand #02", "Gedung Bisnis Center Lt. 1"
  imageUrl: string;
  openTime: string; // "07:00"
  closeTime: string; // "15:30"
  isManualOpen: boolean; // Overrides schedule if needed
  rating: number; // 1.0 - 5.0
  totalReviews: number;
  description: string;
}

export interface ProductItem {
  id: string;
  standId: string;
  name: string; // Judul
  subtitle: string; // Sub-judul
  description: string;
  category: 'Makanan Berat' | 'Snack & Camilan' | 'Minuman Dingin' | 'ATK & Keperluan Sekolah';
  price: number; // Harga jual
  costPrice: number; // Harga modal untuk hitung laba bersih
  stock: number; // Stok aktual
  minStockAlert: number;
  imageUrl: string;
  isPopular?: boolean;
  totalSold: number;
  createdAt: string;
}

export interface CartItem {
  product: ProductItem;
  quantity: number;
}

export interface Transaction {
  id: string;
  invoiceNumber: string;
  standId: string;
  standName: string;
  timestamp: string; // ISO string
  items: {
    productId: string;
    productName: string;
    price: number;
    costPrice: number;
    quantity: number;
    subtotal: number;
    profit: number;
  }[];
  totalAmount: number;
  totalCost: number;
  totalProfit: number;
  paymentMethod: 'Tunai' | 'QRIS Kantin' | 'Kasir Cepat' | 'Kupon Sekolah';
  cashPaid?: number;
  change?: number;
  buyerName?: string;
}

export interface ProductReview {
  id: string;
  productId: string;
  productName: string;
  standId: string;
  buyerName: string;
  buyerGrade: string; // e.g. "XII RPL 1", "Guru Matematika"
  rating: number; // 1 to 5
  comment: string;
  originalComment?: string;
  hasProfanity: boolean;
  flaggedWords: string[];
  createdAt: string;
  replyFromMerchant?: string;
}

export interface SchoolAnnouncement {
  id: string;
  title: string;
  message: string;
  date: string;
  author: string;
  isActive: boolean;
}
