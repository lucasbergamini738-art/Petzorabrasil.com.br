export interface Product {
  id: string;
  name: string;
  price: number;
  originalPrice?: number;
  rating: number;
  reviewCount: number;
  images: string[];
  category: 'dog' | 'cat';
  tag?: string;
  description: string;
  benefits: string[];
  specifications: Record<string, string>;
  stock: number;
  questions: { question: string; answer: string }[];
}

export interface Review {
  id: string;
  userName: string;
  rating: number;
  date: string;
  comment: string;
  verified: boolean;
  likes: number;
  images?: string[];
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface Coupon {
  code: string;
  discountType: 'percentage' | 'fixed';
  value: number;
  minPurchase?: number;
  description: string;
}

export interface Address {
  id: string;
  name: string;
  street: string;
  number: string;
  complement?: string;
  neighborhood: string;
  city: string;
  state: string;
  zipCode: string;
  isDefault: boolean;
}

export interface Order {
  id: string;
  userEmail?: string;
  buyerName?: string;
  buyerPhone?: string;
  buyerCpf?: string;
  date: string;
  items: {
    productId: string;
    name: string;
    price: number;
    quantity: number;
    image: string;
  }[];
  subtotal: number;
  shipping: number;
  discount: number;
  total: number;
  paymentMethod: 'pix' | 'credit_card' | 'debit_card' | 'boleto' | 'mercadopago';
  status: 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled';
  address: Address;
  trackingCode?: string;
  trackingHistory?: {
    date: string;
    time: string;
    location: string;
    status: string;
    description?: string;
  }[];
  paymentDetails?: {
    installments?: number;
    pixCode?: string;
    pixQrCodeBase64?: string;
    initPoint?: string;
    cardBrand?: string;
    cardNumberLast4?: string;
    cardHolder?: string;
    cardLastFour?: string;
    boletoBarcode?: string;
    boletoUrl?: string;
    paymentId?: string;
  };
}

export interface User {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  cpf?: string;
  role: 'customer' | 'admin';
  addresses: Address[];
  wishlist: string[]; // Product IDs
  orders: Order[];
}
