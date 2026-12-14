export type UserRole = 'customer' | 'admin';

export interface UserProfile {
  id: number;
  uid: string;
  email: string | null;
  phone: string | null;
  name: string;
  role: UserRole | string;
  points: number;
}

export interface MenuItem {
  id: number;
  name: string;
  description: string;
  price: number;
  category: string;
  imageUrl: string;
  isAvailable: boolean;
  sortOrder: number;
}

export type NoodleType = 'เส้นเล็ก' | 'เส้นใหญ่' | 'เส้นหมี่' | 'บะหมี่' | 'วุ้นเส้น';
export type SpiceLevel = 'ไม่เผ็ด' | 'เผ็ดน้อย' | 'เผ็ดกลาง' | 'เผ็ดมาก';

export interface CartItem {
  cartItemId: string;
  menuItem: MenuItem;
  noodleType: NoodleType;
  spiceLevel: SpiceLevel;
  notes: string;
  quantity: number;
}

export interface OrderItemRecord {
  id?: number;
  menuItemId?: number | null;
  menuName: string;
  unitPrice: number;
  quantity: number;
  noodleType: string;
  spiceLevel: string;
  notes: string;
  subtotal: number;
}

export type OrderStatus = 'pending' | 'cooking' | 'ready' | 'completed' | 'cancelled';

export interface OrderRecord {
  id: number;
  orderCode: string;
  userId?: number | null;
  customerName: string;
  customerPhone?: string;
  orderType: 'dine_in' | 'takeaway' | string;
  tableNumber: string | null;
  paymentMethod: 'promptpay' | 'cash' | string;
  paymentStatus: 'pending' | 'paid' | string;
  slipImageUrl?: string | null;
  status: OrderStatus | string;
  totalAmount: number;
  pointsEarned: number;
  lineNotified: boolean;
  createdAt: string;
  updatedAt: string;
  items: OrderItemRecord[];
}

export interface ShopPublicInfo {
  shopName: string;
  ownerName: string;
  location: string;
  slogan: string;
  promptpayId: string;
  promptpayName: string;
  adminClaimed: boolean;
  hasEnvPasscode: boolean;
  lineConfigured: boolean;
}

export interface AnalyticsData {
  todayRevenue: number;
  monthRevenue: number;
  totalRevenue: number;
  totalBowls: number;
  totalOrders: number;
  completedOrders: number;
  activeOrders: number;
  topMenus: Array<{
    name: string;
    bowls: number;
    revenue: number;
  }>;
}

export interface LineLogRecord {
  id: number;
  orderId: number | null;
  orderCode: string;
  eventType: string;
  message: string;
  status: string;
  errorDetail: string | null;
  createdAt: string;
}
