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
  generateSeedTransactions,
  INITIAL_REVIEWS,
  INITIAL_ANNOUNCEMENTS,
} from '../data/initialData';

const STORAGE_KEYS = {
  STANDS: 'bizbite_stands_v1',
  PRODUCTS: 'bizbite_products_v1',
  TRANSACTIONS: 'bizbite_transactions_v1',
  REVIEWS: 'bizbite_reviews_v1',
  ANNOUNCEMENTS: 'bizbite_announcements_v1',
  ACTIVE_STAND_ID: 'bizbite_active_stand_id',
};

export class AppStorage {
  public static getStands(): StandProfile[] {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.STANDS);
      if (data) return JSON.parse(data);
    } catch (e) {
      console.error('Failed to load stands', e);
    }
    this.setStands(INITIAL_STANDS);
    return INITIAL_STANDS;
  }

  public static setStands(stands: StandProfile[]): void {
    localStorage.setItem(STORAGE_KEYS.STANDS, JSON.stringify(stands));
  }

  public static updateStand(updated: StandProfile): void {
    const stands = this.getStands();
    const index = stands.findIndex((s) => s.id === updated.id);
    if (index >= 0) {
      stands[index] = updated;
    } else {
      stands.push(updated);
    }
    this.setStands(stands);
  }

  public static getProducts(): ProductItem[] {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.PRODUCTS);
      if (data) return JSON.parse(data);
    } catch (e) {
      console.error('Failed to load products', e);
    }
    this.setProducts(INITIAL_PRODUCTS);
    return INITIAL_PRODUCTS;
  }

  public static setProducts(products: ProductItem[]): void {
    localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(products));
  }

  public static saveProduct(product: ProductItem): void {
    const products = this.getProducts();
    const index = products.findIndex((p) => p.id === product.id);
    if (index >= 0) {
      products[index] = product;
    } else {
      products.unshift(product);
    }
    this.setProducts(products);
  }

  public static deleteProduct(productId: string): void {
    const products = this.getProducts().filter((p) => p.id !== productId);
    this.setProducts(products);
  }

  public static adjustStock(productId: string, delta: number): ProductItem | null {
    const products = this.getProducts();
    const item = products.find((p) => p.id === productId);
    if (item) {
      item.stock = Math.max(0, item.stock + delta);
      this.setProducts(products);
      return item;
    }
    return null;
  }

  public static setExactStock(productId: string, stock: number): ProductItem | null {
    const products = this.getProducts();
    const item = products.find((p) => p.id === productId);
    if (item) {
      item.stock = Math.max(0, stock);
      this.setProducts(products);
      return item;
    }
    return null;
  }

  public static getTransactions(): Transaction[] {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.TRANSACTIONS);
      if (data) return JSON.parse(data);
    } catch (e) {
      console.error('Failed to load transactions', e);
    }
    const seeds = generateSeedTransactions();
    this.setTransactions(seeds);
    return seeds;
  }

  public static setTransactions(transactions: Transaction[]): void {
    localStorage.setItem(STORAGE_KEYS.TRANSACTIONS, JSON.stringify(transactions));
  }

  public static addTransaction(transaction: Transaction): void {
    const list = this.getTransactions();
    list.unshift(transaction);
    this.setTransactions(list);

    // Also deduct product stocks and increase totalSold
    const products = this.getProducts();
    for (const item of transaction.items) {
      const prod = products.find((p) => p.id === item.productId);
      if (prod) {
        prod.stock = Math.max(0, prod.stock - item.quantity);
        prod.totalSold = (prod.totalSold || 0) + item.quantity;
      }
    }
    this.setProducts(products);
  }

  public static getReviews(): ProductReview[] {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.REVIEWS);
      if (data) return JSON.parse(data);
    } catch (e) {
      console.error('Failed to load reviews', e);
    }
    this.setReviews(INITIAL_REVIEWS);
    return INITIAL_REVIEWS;
  }

  public static setReviews(reviews: ProductReview[]): void {
    localStorage.setItem(STORAGE_KEYS.REVIEWS, JSON.stringify(reviews));
  }

  public static addReview(review: ProductReview): void {
    const list = this.getReviews();
    list.unshift(review);
    this.setReviews(list);

    // Recalculate stand rating
    const standReviews = list.filter((r) => r.standId === review.standId);
    if (standReviews.length > 0) {
      const avg = standReviews.reduce((acc, r) => acc + r.rating, 0) / standReviews.length;
      const stands = this.getStands();
      const stand = stands.find((s) => s.id === review.standId);
      if (stand) {
        stand.rating = Math.round(avg * 10) / 10;
        stand.totalReviews = standReviews.length;
        this.setStands(stands);
      }
    }
  }

  public static replyReview(reviewId: string, reply: string): void {
    const reviews = this.getReviews();
    const item = reviews.find((r) => r.id === reviewId);
    if (item) {
      item.replyFromMerchant = reply;
      this.setReviews(reviews);
    }
  }

  public static getAnnouncements(): SchoolAnnouncement[] {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.ANNOUNCEMENTS);
      if (data) return JSON.parse(data);
    } catch (e) {
      console.error('Failed to load announcements', e);
    }
    this.setAnnouncements(INITIAL_ANNOUNCEMENTS);
    return INITIAL_ANNOUNCEMENTS;
  }

  public static setAnnouncements(list: SchoolAnnouncement[]): void {
    localStorage.setItem(STORAGE_KEYS.ANNOUNCEMENTS, JSON.stringify(list));
  }

  public static addAnnouncement(ann: SchoolAnnouncement): void {
    const list = this.getAnnouncements();
    list.unshift(ann);
    this.setAnnouncements(list);
  }

  public static deleteAnnouncement(id: string): void {
    const list = this.getAnnouncements().filter((a) => a.id !== id);
    this.setAnnouncements(list);
  }

  public static getActiveStandId(): string {
    return localStorage.getItem(STORAGE_KEYS.ACTIVE_STAND_ID) || 'stand-01';
  }

  public static setActiveStandId(id: string): void {
    localStorage.setItem(STORAGE_KEYS.ACTIVE_STAND_ID, id);
  }

  public static resetToDefault(): void {
    localStorage.removeItem(STORAGE_KEYS.STANDS);
    localStorage.removeItem(STORAGE_KEYS.PRODUCTS);
    localStorage.removeItem(STORAGE_KEYS.TRANSACTIONS);
    localStorage.removeItem(STORAGE_KEYS.REVIEWS);
    localStorage.removeItem(STORAGE_KEYS.ANNOUNCEMENTS);
    this.getStands();
    this.getProducts();
    this.getTransactions();
    this.getReviews();
    this.getAnnouncements();
  }
}
