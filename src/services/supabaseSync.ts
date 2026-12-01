import { supabase } from '../lib/supabase';
import {
  StandProfile,
  ProductItem,
  Transaction,
  ProductReview,
  SchoolAnnouncement,
} from '../types';
import {
  INITIAL_STANDS,
  INITIAL_PRODUCTS,
  INITIAL_REVIEWS,
  INITIAL_ANNOUNCEMENTS,
} from '../data/initialData';

interface StandRow {
  id: string;
  name: string;
  tagline: string;
  category: StandProfile['category'];
  owner_name: string;
  phone: string;
  location: string;
  image_url: string;
  open_time: string;
  close_time: string;
  is_manual_open: boolean;
  rating: number;
  total_reviews: number;
  description: string;
}

interface ProductRow {
  id: string;
  stand_id: string;
  name: string;
  subtitle: string;
  description: string;
  category: ProductItem['category'];
  price: number;
  cost_price: number;
  stock: number;
  min_stock_alert: number;
  image_url: string;
  is_popular: boolean | null;
  total_sold: number;
  created_at: string;
}

interface TransactionRow {
  id: string;
  invoice_number: string;
  stand_id: string;
  stand_name: string;
  timestamp: string;
  items: Transaction['items'];
  total_amount: number;
  total_cost: number;
  total_profit: number;
  payment_method: Transaction['paymentMethod'];
  cash_paid: number | null;
  change: number | null;
  buyer_name: string | null;
}

interface ReviewRow {
  id: string;
  product_id: string;
  product_name: string;
  stand_id: string;
  buyer_name: string;
  buyer_grade: string;
  rating: number;
  comment: string;
  original_comment: string | null;
  has_profanity: boolean;
  flagged_words: string[];
  created_at: string;
  reply_from_merchant: string | null;
}

interface AnnouncementRow {
  id: string;
  title: string;
  message: string;
  date: string;
  author: string;
  is_active: boolean;
}

function toStandRow(s: StandProfile): StandRow {
  return {
    id: s.id,
    name: s.name,
    tagline: s.tagline,
    category: s.category,
    owner_name: s.ownerName,
    phone: s.phone,
    location: s.location,
    image_url: s.imageUrl,
    open_time: s.openTime,
    close_time: s.closeTime,
    is_manual_open: s.isManualOpen,
    rating: Number(s.rating),
    total_reviews: s.totalReviews,
    description: s.description,
  };
}

function fromStandRow(r: StandRow): StandProfile {
  return {
    id: r.id,
    name: r.name,
    tagline: r.tagline,
    category: r.category,
    ownerName: r.owner_name,
    phone: r.phone,
    location: r.location,
    imageUrl: r.image_url,
    openTime: r.open_time,
    closeTime: r.close_time,
    isManualOpen: r.is_manual_open,
    rating: Number(r.rating),
    totalReviews: r.total_reviews,
    description: r.description,
  };
}

function toProductRow(p: ProductItem): ProductRow {
  return {
    id: p.id,
    stand_id: p.standId,
    name: p.name,
    subtitle: p.subtitle,
    description: p.description,
    category: p.category,
    price: p.price,
    cost_price: p.costPrice,
    stock: p.stock,
    min_stock_alert: p.minStockAlert,
    image_url: p.imageUrl,
    is_popular: Boolean(p.isPopular),
    total_sold: p.totalSold,
    created_at: p.createdAt,
  };
}

function fromProductRow(r: ProductRow): ProductItem {
  return {
    id: r.id,
    standId: r.stand_id,
    name: r.name,
    subtitle: r.subtitle,
    description: r.description,
    category: r.category,
    price: r.price,
    costPrice: r.cost_price,
    stock: r.stock,
    minStockAlert: r.min_stock_alert,
    imageUrl: r.image_url,
    isPopular: Boolean(r.is_popular),
    totalSold: r.total_sold,
    createdAt: r.created_at,
  };
}

function toTransactionRow(t: Transaction): TransactionRow {
  return {
    id: t.id,
    invoice_number: t.invoiceNumber,
    stand_id: t.standId,
    stand_name: t.standName,
    timestamp: t.timestamp,
    items: t.items,
    total_amount: t.totalAmount,
    total_cost: t.totalCost,
    total_profit: t.totalProfit,
    payment_method: t.paymentMethod,
    cash_paid: t.cashPaid ?? null,
    change: t.change ?? null,
    buyer_name: t.buyerName ?? null,
  };
}

function fromTransactionRow(r: TransactionRow): Transaction {
  return {
    id: r.id,
    invoiceNumber: r.invoice_number,
    standId: r.stand_id,
    standName: r.stand_name,
    timestamp: r.timestamp,
    items: Array.isArray(r.items) ? r.items : [],
    totalAmount: r.total_amount,
    totalCost: r.total_cost,
    totalProfit: r.total_profit,
    paymentMethod: r.payment_method,
    cashPaid: r.cash_paid ?? undefined,
    change: r.change ?? undefined,
    buyerName: r.buyer_name ?? undefined,
  };
}

function toReviewRow(rev: ProductReview): ReviewRow {
  return {
    id: rev.id,
    product_id: rev.productId,
    product_name: rev.productName,
    stand_id: rev.standId,
    buyer_name: rev.buyerName,
    buyer_grade: rev.buyerGrade,
    rating: rev.rating,
    comment: rev.comment,
    original_comment: rev.originalComment ?? null,
    has_profanity: rev.hasProfanity,
    flagged_words: rev.flaggedWords,
    created_at: rev.createdAt,
    reply_from_merchant: rev.replyFromMerchant ?? null,
  };
}

function fromReviewRow(r: ReviewRow): ProductReview {
  return {
    id: r.id,
    productId: r.product_id,
    productName: r.product_name,
    standId: r.stand_id,
    buyerName: r.buyer_name,
    buyerGrade: r.buyer_grade,
    rating: r.rating,
    comment: r.comment,
    originalComment: r.original_comment ?? undefined,
    hasProfanity: r.has_profanity,
    flaggedWords: Array.isArray(r.flagged_words) ? r.flagged_words : [],
    createdAt: r.created_at,
    replyFromMerchant: r.reply_from_merchant ?? undefined,
  };
}

function fromAnnouncementRow(r: AnnouncementRow): SchoolAnnouncement {
  return {
    id: r.id,
    title: r.title,
    message: r.message,
    date: r.date,
    author: r.author,
    isActive: r.is_active,
  };
}

export const SupabaseSync = {
  async hydrateAll(): Promise<{
    stands?: StandProfile[];
    products?: ProductItem[];
    transactions?: Transaction[];
    reviews?: ProductReview[];
    announcements?: SchoolAnnouncement[];
  } | null> {
    if (!supabase) return null;

    try {
      const [standsRes, productsRes, txRes, revRes, annRes] = await Promise.all([
        supabase.from('stands').select('*').order('id', { ascending: true }),
        supabase.from('products').select('*').order('created_at', { ascending: false }),
        supabase.from('transactions').select('*').order('timestamp', { ascending: false }),
        supabase.from('product_reviews').select('*').order('created_at', { ascending: false }),
        supabase.from('school_announcements').select('*').order('created_at', { ascending: false }),
      ]);

      if (standsRes.error) return null;

      let stands = (standsRes.data as StandRow[] | null)?.map(fromStandRow) ?? [];
      let products = (productsRes.data as ProductRow[] | null)?.map(fromProductRow) ?? [];
      const transactions =
        (txRes.data as TransactionRow[] | null)?.map(fromTransactionRow) ?? [];
      let reviews = (revRes.data as ReviewRow[] | null)?.map(fromReviewRow) ?? [];
      let announcements =
        (annRes.data as AnnouncementRow[] | null)?.map(fromAnnouncementRow) ?? [];

      // Seed initial canteen catalog when Supabase tables are newly created and empty
      if (stands.length === 0) {
        const { error: seedStandErr } = await supabase
          .from('stands')
          .upsert(INITIAL_STANDS.map(toStandRow), { onConflict: 'id' });
        if (!seedStandErr) {
          stands = INITIAL_STANDS;
          await supabase
            .from('products')
            .upsert(INITIAL_PRODUCTS.map(toProductRow), { onConflict: 'id' });
          products = INITIAL_PRODUCTS;
          await supabase
            .from('product_reviews')
            .upsert(INITIAL_REVIEWS.map(toReviewRow), { onConflict: 'id' });
          reviews = INITIAL_REVIEWS;
          await supabase.from('school_announcements').upsert(
            INITIAL_ANNOUNCEMENTS.map((a) => ({
              id: a.id,
              title: a.title,
              message: a.message,
              date: a.date,
              author: a.author,
              is_active: a.isActive,
            })),
            { onConflict: 'id' }
          );
          announcements = INITIAL_ANNOUNCEMENTS;
        }
      }

      return {
        stands: stands.length > 0 ? stands : undefined,
        products: products.length > 0 ? products : undefined,
        transactions: transactions.length > 0 ? transactions : undefined,
        reviews: reviews.length > 0 ? reviews : undefined,
        announcements: announcements.length > 0 ? announcements : undefined,
      };
    } catch {
      return null;
    }
  },

  async upsertStand(stand: StandProfile): Promise<void> {
    if (!supabase) return;
    await supabase.from('stands').upsert(toStandRow(stand), { onConflict: 'id' });
  },

  async upsertProduct(product: ProductItem): Promise<void> {
    if (!supabase) return;
    await supabase.from('products').upsert(toProductRow(product), { onConflict: 'id' });
  },

  async deleteProduct(productId: string): Promise<void> {
    if (!supabase) return;
    await supabase.from('products').delete().eq('id', productId);
  },

  async updateProductStock(productId: string, stock: number, totalSold?: number): Promise<void> {
    if (!supabase) return;
    const payload: { stock: number; total_sold?: number } = { stock };
    if (typeof totalSold === 'number') {
      payload.total_sold = totalSold;
    }
    await supabase.from('products').update(payload).eq('id', productId);
  },

  async insertTransaction(tx: Transaction, updatedProducts: ProductItem[]): Promise<void> {
    if (!supabase) return;
    await supabase.from('transactions').upsert(toTransactionRow(tx), { onConflict: 'id' });
    for (const item of tx.items) {
      const updated = updatedProducts.find((p) => p.id === item.productId);
      if (updated) {
        await supabase
          .from('products')
          .update({ stock: updated.stock, total_sold: updated.totalSold })
          .eq('id', updated.id);
      }
    }
  },

  async insertReview(review: ProductReview, updatedStand?: StandProfile): Promise<void> {
    if (!supabase) return;
    await supabase.from('product_reviews').upsert(toReviewRow(review), { onConflict: 'id' });
    if (updatedStand) {
      await supabase
        .from('stands')
        .update({
          rating: updatedStand.rating,
          total_reviews: updatedStand.totalReviews,
        })
        .eq('id', updatedStand.id);
    }
  },

  async replyReview(reviewId: string, reply: string): Promise<void> {
    if (!supabase) return;
    await supabase
      .from('product_reviews')
      .update({ reply_from_merchant: reply })
      .eq('id', reviewId);
  },
};
