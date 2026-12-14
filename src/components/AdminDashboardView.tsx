import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  Bell,
  CheckCircle2,
  ClipboardList,
  Edit3,
  Eye,
  Plus,
  RefreshCw,
  Send,
  Settings,
  ShieldAlert,
  Trash2,
  Upload,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  AnalyticsData,
  LineLogRecord,
  MenuItem,
  OrderRecord,
  ShopPublicInfo,
} from '../types';

interface AdminDashboardViewProps {
  shopInfo: ShopPublicInfo | null;
  menuItems: MenuItem[];
  onRefreshMenu: () => void;
  onRefreshShopInfo: () => void;
}

const ORDER_STATUS_TH: Record<string, string> = {
  pending: 'รอรับออเดอร์',
  cooking: 'กำลังปรุง',
  ready: 'พร้อมเสิร์ฟ',
  completed: 'เสร็จสิ้น',
  cancelled: 'ยกเลิก',
};

export const AdminDashboardView: React.FC<AdminDashboardViewProps> = ({
  shopInfo,
  menuItems,
  onRefreshMenu,
  onRefreshShopInfo,
}) => {
  const { user, getAuthHeader, signInWithGoogle, adminAccess } = useAuth();

  const [passcode, setPasscode] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authSubmitting, setAuthSubmitting] = useState(false);

  const [adminTab, setAdminTab] = useState<'orders' | 'menu' | 'analytics' | 'settings'>('orders');
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [orderFilter, setOrderFilter] = useState<string>('all');
  const [slipPreview, setSlipPreview] = useState<string | null>(null);
  const [actionToast, setActionToast] = useState<string | null>(null);

  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [lineLogs, setLineLogs] = useState<LineLogRecord[]>([]);

  // Settings form state
  const [promptpayId, setPromptpayId] = useState('');
  const [promptpayName, setPromptpayName] = useState('');
  const [lineTokenInput, setLineTokenInput] = useState('');
  const [lineTokenPreview, setLineTokenPreview] = useState('');
  const [lineTargetId, setLineTargetId] = useState('');
  const [usingEnvLine, setUsingEnvLine] = useState(false);
  const [notifyOnCreate, setNotifyOnCreate] = useState(true);
  const [notifyOnComplete, setNotifyOnComplete] = useState(true);

  // Menu modal state
  const [editingMenu, setEditingMenu] = useState<Partial<MenuItem> | null>(null);
  const [menuFormName, setMenuFormName] = useState('');
  const [menuFormDesc, setMenuFormDesc] = useState('');
  const [menuFormPrice, setMenuFormPrice] = useState('40');
  const [menuFormCat, setMenuFormCat] = useState('น้ำใส');
  const [menuFormImg, setMenuFormImg] = useState('/src/assets/images/menu_pork_noodle_1796006555096.jpg');
  const [menuSaving, setMenuSaving] = useState(false);

  const showToast = (msg: string) => {
    setActionToast(msg);
    window.setTimeout(() => setActionToast(null), 4000);
  };

  const fetchOrders = useCallback(async () => {
    const headers = await getAuthHeader();
    if (!headers.Authorization) return;
    const res = await fetch('/api/admin/orders', { headers });
    if (res.ok) {
      const data = await res.json();
      setOrders(data.orders || []);
    }
  }, [getAuthHeader]);

  const fetchAnalytics = useCallback(async () => {
    const headers = await getAuthHeader();
    if (!headers.Authorization) return;
    const res = await fetch('/api/admin/analytics', { headers });
    if (res.ok) {
      const data = await res.json();
      setAnalytics(data);
    }
  }, [getAuthHeader]);

  const fetchSettings = useCallback(async () => {
    const headers = await getAuthHeader();
    if (!headers.Authorization) return;
    const res = await fetch('/api/admin/settings', { headers });
    if (res.ok) {
      const data = await res.json();
      setPromptpayId(data.settings.promptpayId);
      setPromptpayName(data.settings.promptpayName);
      setLineTokenPreview(data.settings.lineTokenPreview);
      setLineTargetId(data.settings.lineTargetId);
      setUsingEnvLine(data.settings.usingEnvLineConfig);
      setNotifyOnCreate(data.settings.lineNotifyOnCreate);
      setNotifyOnComplete(data.settings.lineNotifyOnComplete);
      setLineLogs(data.logs || []);
    }
  }, [getAuthHeader]);

  const isAdmin = user?.role === 'admin';

  useEffect(() => {
    if (!isAdmin) return;
    fetchOrders();
    fetchAnalytics();
    fetchSettings();
    const timer = window.setInterval(() => {
      fetchOrders();
      if (adminTab === 'analytics') fetchAnalytics();
    }, 4500);
    return () => window.clearInterval(timer);
  }, [isAdmin, adminTab, fetchOrders, fetchAnalytics, fetchSettings]);

  const handleAdminPasscodeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthSubmitting(true);
    try {
      await adminAccess(passcode);
      setPasscode('');
      onRefreshShopInfo();
    } catch (err: unknown) {
      setAuthError(err instanceof Error ? err.message : 'เข้าสู่ระบบไม่สำเร็จ');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleGoogleAdmin = async () => {
    setAuthError(null);
    setAuthSubmitting(true);
    try {
      const profile = await signInWithGoogle();
      if (profile.role !== 'admin') {
        setAuthError('บัญชี Google นี้ยังไม่มีสิทธิ์ผู้ดูแลร้าน กรุณาใช้รหัสผ่านเจ้าของร้าน');
      }
    } catch (err: unknown) {
      setAuthError(err instanceof Error ? err.message : 'เข้าสู่ระบบไม่สำเร็จ');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleUpdateOrderStatus = async (
    orderId: number,
    status: string,
    paymentStatus?: string
  ) => {
    const headers = await getAuthHeader();
    const res = await fetch(`/api/admin/orders/${orderId}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        ...headers,
      },
      body: JSON.stringify({ status, paymentStatus }),
    });
    const data = await res.json();
    if (res.ok) {
      await fetchOrders();
      fetchAnalytics();
      fetchSettings();
      if (status === 'completed') {
        if (data.lineStatus === 'sent') {
          showToast('อัปเดตออเดอร์เสร็จสิ้น และส่งแจ้งเตือน LINE เรียบร้อยแล้ว');
        } else {
          showToast('อัปเดตออเดอร์เสร็จสิ้น (บันทึกข้อความแจ้งเตือนในระบบแล้ว)');
        }
      } else {
        showToast(`อัปเดตสถานะเป็น "${ORDER_STATUS_TH[status] || status}" แล้ว`);
      }
    }
  };

  const handleManualLineNotify = async (orderId: number) => {
    const headers = await getAuthHeader();
    const res = await fetch(`/api/admin/orders/${orderId}/notify-line`, {
      method: 'POST',
      headers,
    });
    const data = await res.json();
    fetchSettings();
    if (data.status === 'sent') {
      showToast('ส่งแจ้งเตือนออเดอร์ไปยัง LINE สำเร็จ');
    } else {
      showToast(data.error || 'บันทึกข้อความแล้ว (กรุณาตั้งค่า LINE Token ในแท็บตั้งค่า)');
    }
  };

  const openMenuEditor = (item?: MenuItem) => {
    if (item) {
      setEditingMenu(item);
      setMenuFormName(item.name);
      setMenuFormDesc(item.description);
      setMenuFormPrice(String(item.price));
      setMenuFormCat(item.category);
      setMenuFormImg(item.imageUrl);
    } else {
      setEditingMenu({});
      setMenuFormName('');
      setMenuFormDesc('');
      setMenuFormPrice('45');
      setMenuFormCat('ก๋วยเตี๋ยว');
      setMenuFormImg('/src/assets/images/menu_pork_noodle_1796006555096.jpg');
    }
  };

  const handleMenuImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      showToast('กรุณาเลือกไฟล์รูป PNG, JPG หรือ WEBP');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setMenuFormImg(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleSaveMenu = async (e: React.FormEvent) => {
    e.preventDefault();
    setMenuSaving(true);
    try {
      const headers = await getAuthHeader();
      const payload = {
        name: menuFormName,
        description: menuFormDesc,
        price: Number(menuFormPrice),
        category: menuFormCat,
        imageUrl: menuFormImg,
      };
      const isEdit = Boolean(editingMenu?.id);
      const res = await fetch(
        isEdit ? `/api/admin/menu/${editingMenu!.id}` : '/api/admin/menu',
        {
          method: isEdit ? 'PUT' : 'POST',
          headers: { 'Content-Type': 'application/json', ...headers },
          body: JSON.stringify(payload),
        }
      );
      if (res.ok) {
        setEditingMenu(null);
        onRefreshMenu();
        showToast(isEdit ? 'แก้ไขเมนูเรียบร้อยแล้ว' : 'เพิ่มเมนูใหม่เรียบร้อยแล้ว');
      }
    } finally {
      setMenuSaving(false);
    }
  };

  const handleToggleStock = async (item: MenuItem) => {
    const headers = await getAuthHeader();
    const res = await fetch(`/api/admin/menu/${item.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify({ isAvailable: !item.isAvailable }),
    });
    if (res.ok) {
      onRefreshMenu();
      showToast(
        !item.isAvailable
          ? `เปิดขาย "${item.name}" แล้ว`
          : `ปิด "สินค้าหมด" สำหรับ "${item.name}" แล้ว`
      );
    }
  };

  const handleDeleteMenu = async (item: MenuItem) => {
    const headers = await getAuthHeader();
    const res = await fetch(`/api/admin/menu/${item.id}`, {
      method: 'DELETE',
      headers,
    });
    if (res.ok) {
      onRefreshMenu();
      showToast(`ลบเมนู "${item.name}" แล้ว`);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    const headers = await getAuthHeader();
    const res = await fetch('/api/admin/settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify({
        promptpayId,
        promptpayName,
        lineChannelAccessToken: lineTokenInput || undefined,
        lineTargetId,
        lineNotifyOnCreate: notifyOnCreate,
        lineNotifyOnComplete: notifyOnComplete,
      }),
    });
    if (res.ok) {
      setLineTokenInput('');
      fetchSettings();
      onRefreshShopInfo();
      showToast('บันทึกการตั้งค่าร้านและการแจ้งเตือน LINE แล้ว');
    }
  };

  const handleTestLine = async () => {
    const headers = await getAuthHeader();
    const res = await fetch('/api/admin/line-test', {
      method: 'POST',
      headers,
    });
    const data = await res.json();
    fetchSettings();
    if (res.ok) {
      showToast('ส่งข้อความทดสอบไปยัง LINE สำเร็จ!');
    } else {
      showToast(data.error || 'ส่งข้อความทดสอบไม่สำเร็จ');
    }
  };

  const filteredOrders = useMemo(() => {
    if (orderFilter === 'all') return orders;
    return orders.filter((o) => o.status === orderFilter);
  }, [orders, orderFilter]);

  // Admin Guard Gate
  if (!isAdmin) {
    const needsFirstRunClaim =
      shopInfo && !shopInfo.hasEnvPasscode && !shopInfo.adminClaimed;

    return (
      <section className="max-w-md mx-auto px-4 sm:px-6 py-12">
        <div className="bg-white border border-[#E7E1D7] rounded-2xl p-6 sm:p-8">
          <div className="w-12 h-12 rounded-xl bg-[#FEF2F2] text-[#B91C1C] flex items-center justify-center mb-4">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <p className="text-xs font-semibold text-[#B91C1C]">เฉพาะเจ้าของร้านเท่านั้น</p>
          <h1 className="font-display text-2xl font-bold text-[#141210] mt-1">
            ระบบหลังบ้าน (นายไผ่ทอง ราษีทอง)
          </h1>
          <p className="text-sm text-[#57534E] mt-1.5">
            {needsFirstRunClaim
              ? 'ตั้งรหัสผ่านผู้ดูแลร้านครั้งแรก เพื่อเปิดใช้งานแดชบอร์ดจัดการออเดอร์และเมนู'
              : 'กรุณายืนยันตัวตนด้วยรหัสผ่านผู้ดูแลร้าน หรือบัญชี Google เจ้าของร้าน'}
          </p>

          <form onSubmit={handleAdminPasscodeSubmit} className="mt-5 space-y-3.5">
            <div>
              <label className="block text-xs font-semibold text-[#141210] mb-1">
                {needsFirstRunClaim
                  ? 'กำหนดรหัสผ่าน Admin (อย่างน้อย 6 ตัวอักษร)'
                  : 'รหัสผ่านผู้ดูแลร้าน'}
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3.5 py-2.5 text-sm bg-[#FAF8F5] border border-[#E7E1D7] rounded-xl focus:outline-none focus:border-[#141210]"
              />
            </div>

            {authError && (
              <div className="p-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#B91C1C]">
                {authError}
              </div>
            )}

            <button
              type="submit"
              disabled={authSubmitting}
              className="w-full py-3 text-sm font-semibold bg-[#141210] hover:bg-[#B91C1C] text-white rounded-xl transition-colors cursor-pointer"
            >
              {authSubmitting
                ? 'กำลังตรวจสอบ...'
                : needsFirstRunClaim
                ? 'ตั้งรหัสผ่าน & เข้าสู่ระบบหลังบ้าน'
                : 'เข้าสู่ระบบหลังบ้าน'}
            </button>
          </form>

          <div className="my-4 flex items-center gap-3 text-xs text-[#78716C]">
            <div className="flex-1 h-px bg-[#E7E1D7]" />
            <span>หรือ</span>
            <div className="flex-1 h-px bg-[#E7E1D7]" />
          </div>

          <button
            type="button"
            disabled={authSubmitting}
            onClick={handleGoogleAdmin}
            className="w-full py-2.5 px-4 text-sm font-semibold bg-white border border-[#E7E1D7] hover:bg-[#FAF8F5] text-[#141210] rounded-xl transition-colors cursor-pointer"
          >
            เข้าสู่ระบบด้วย Google (เจ้าของร้าน)
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Header & Tabs */}
      <div className="bg-[#141210] text-white rounded-2xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div>
          <p className="text-xs text-[#F59E0B] font-medium">
            ระบบจัดการร้านก๋วยเตี๋ยวไผ่ทอง <span aria-hidden="true">·</span> นายไผ่ทอง ราษีทอง
          </p>
          <h1 className="font-display text-2xl font-bold mt-1">
            แดชบอร์ดหลังบ้าน (Admin)
          </h1>
        </div>

        <div className="flex flex-wrap gap-1.5 bg-[#1F1C18] p-1.5 rounded-xl">
          <button
            type="button"
            onClick={() => setAdminTab('orders')}
            className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg cursor-pointer whitespace-nowrap ${
              adminTab === 'orders' ? 'bg-[#B91C1C] text-white' : 'text-[#D6D3CD] hover:text-white'
            }`}
          >
            <ClipboardList className="w-4 h-4" />
            <span>จัดการออเดอร์ ({orders.filter((o) => o.status !== 'completed' && o.status !== 'cancelled').length})</span>
          </button>
          <button
            type="button"
            onClick={() => setAdminTab('menu')}
            className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg cursor-pointer whitespace-nowrap ${
              adminTab === 'menu' ? 'bg-[#B91C1C] text-white' : 'text-[#D6D3CD] hover:text-white'
            }`}
          >
            <UtensilsCrossed className="w-4 h-4" />
            <span>จัดการเมนู</span>
          </button>
          <button
            type="button"
            onClick={() => setAdminTab('analytics')}
            className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg cursor-pointer whitespace-nowrap ${
              adminTab === 'analytics' ? 'bg-[#B91C1C] text-white' : 'text-[#D6D3CD] hover:text-white'
            }`}
          >
            <BarChart3 className="w-4 h-4" />
            <span>สรุปยอดขาย</span>
          </button>
          <button
            type="button"
            onClick={() => setAdminTab('settings')}
            className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg cursor-pointer whitespace-nowrap ${
              adminTab === 'settings' ? 'bg-[#B91C1C] text-white' : 'text-[#D6D3CD] hover:text-white'
            }`}
          >
            <Settings className="w-4 h-4" />
            <span>ตั้งค่า & LINE</span>
          </button>
        </div>
      </div>

      {actionToast && (
        <div className="p-3.5 rounded-xl bg-[#141210] text-[#F59E0B] text-sm font-medium flex items-center justify-between">
          <span>{actionToast}</span>
          <button type="button" onClick={() => setActionToast(null)} className="text-white cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* TAB 1: LIVE ORDERS */}
      {adminTab === 'orders' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5 p-1 bg-[#EFECE6] rounded-xl">
              {[
                { key: 'all', label: 'ทั้งหมด' },
                { key: 'pending', label: 'รอรับออเดอร์' },
                { key: 'cooking', label: 'กำลังปรุง' },
                { key: 'ready', label: 'พร้อมเสิร์ฟ' },
                { key: 'completed', label: 'เสร็จสิ้น' },
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setOrderFilter(tab.key)}
                  className={`px-3 py-1.5 text-xs sm:text-sm font-medium rounded-lg cursor-pointer whitespace-nowrap ${
                    orderFilter === tab.key
                      ? 'bg-white text-[#141210] shadow-xs'
                      : 'text-[#57534E] hover:text-[#141210]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={fetchOrders}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-white border border-[#E7E1D7] rounded-xl hover:bg-[#FAF8F5] cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>อัปเดตออเดอร์</span>
            </button>
          </div>

          {filteredOrders.length === 0 ? (
            <div className="bg-white border border-[#E7E1D7] rounded-2xl p-10 text-center text-sm text-[#57534E]">
              ยังไม่มีรายการออเดอร์ในสถานะนี้
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {filteredOrders.map((order) => (
                <div
                  key={order.id}
                  className="bg-white border border-[#E7E1D7] rounded-2xl p-5 flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3 border-b border-[#E7E1D7] pb-3">
                      <div>
                        <p className="text-xs text-[#78716C]">
                          {new Date(order.createdAt).toLocaleString('th-TH', {
                            dateStyle: 'short',
                            timeStyle: 'short',
                          })}{' '}
                          <span aria-hidden="true">·</span>{' '}
                          {order.orderType === 'dine_in'
                            ? `โต๊ะ ${order.tableNumber}`
                            : 'รับกลับบ้าน'}
                        </p>
                        <h3 className="font-mono-num text-lg font-bold text-[#141210]">
                          {order.orderCode} — {order.customerName}
                        </h3>
                        <p className="text-xs text-[#57534E]">
                          โทร: {order.customerPhone} <span aria-hidden="true">·</span>{' '}
                          {order.paymentMethod === 'promptpay' ? 'QR PromptPay' : 'เงินสดหน้าร้าน'} (
                          {order.paymentStatus === 'paid' ? 'ชำระแล้ว' : 'รอชำระ'})
                        </p>
                      </div>
                      <div className="text-right">
                        <span className="font-mono-num tabular-nums text-lg font-bold text-[#B91C1C]">
                          ฿{order.totalAmount}
                        </span>
                        <p className="text-xs font-semibold text-[#141210] mt-0.5">
                          {ORDER_STATUS_TH[order.status] || order.status}
                        </p>
                      </div>
                    </div>

                    <ul className="mt-3 space-y-2 text-sm">
                      {order.items.map((item, idx) => (
                        <li key={item.id || idx} className="flex justify-between gap-2">
                          <div>
                            <span className="font-semibold text-[#141210]">
                              {item.menuName} x{item.quantity}
                            </span>
                            <p className="text-xs text-[#57534E]">
                              {item.noodleType} · {item.spiceLevel}
                              {item.notes ? ` · ${item.notes}` : ''}
                            </p>
                          </div>
                          <span className="font-mono-num tabular-nums text-[#57534E]">
                            ฿{item.subtotal}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Actions */}
                  <div className="pt-3 border-t border-[#E7E1D7] flex flex-wrap items-center gap-2">
                    {order.slipImageUrl && (
                      <button
                        type="button"
                        onClick={() => setSlipPreview(order.slipImageUrl!)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-[#FAF8F5] border border-[#E7E1D7] rounded-lg hover:border-[#141210] cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>ดูสลิปโอนเงิน</span>
                      </button>
                    )}

                    {order.status === 'pending' && (
                      <button
                        type="button"
                        onClick={() => handleUpdateOrderStatus(order.id, 'cooking')}
                        className="px-3.5 py-2 text-xs font-semibold bg-[#141210] text-white rounded-lg hover:bg-[#292524] cursor-pointer"
                      >
                        รับออเดอร์ & เริ่มปรุง
                      </button>
                    )}
                    {order.status === 'cooking' && (
                      <button
                        type="button"
                        onClick={() => handleUpdateOrderStatus(order.id, 'ready')}
                        className="px-3.5 py-2 text-xs font-semibold bg-[#D97706] text-white rounded-lg hover:bg-[#B45309] cursor-pointer"
                      >
                        ปรุงเสร็จ · พร้อมเสิร์ฟ
                      </button>
                    )}
                    {(order.status === 'ready' || order.status === 'cooking' || order.status === 'pending') && (
                      <button
                        type="button"
                        onClick={() => handleUpdateOrderStatus(order.id, 'completed', 'paid')}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[#15803D] text-white rounded-lg hover:bg-[#166534] cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>เสร็จสิ้น (แจ้ง LINE)</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => handleManualLineNotify(order.id)}
                      className="ml-auto inline-flex items-center gap-1 px-2.5 py-2 text-xs font-medium text-[#15803D] border border-[#BBF7D0] bg-[#F0FDF4] rounded-lg hover:bg-[#DCFCE7] cursor-pointer"
                    >
                      <Bell className="w-3.5 h-3.5" />
                      <span>ส่ง LINE</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: MENU CRUD */}
      {adminTab === 'menu' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-bold text-[#141210]">
              รายการเมนูทั้งหมด ({menuItems.length})
            </h2>
            <button
              type="button"
              onClick={() => openMenuEditor()}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold bg-[#B91C1C] hover:bg-[#991B1B] text-white rounded-xl cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>เพิ่มเมนูใหม่</span>
            </button>
          </div>

          <div className="bg-white border border-[#E7E1D7] rounded-2xl divide-y divide-[#E7E1D7]">
            {menuItems.map((item) => (
              <div
                key={item.id}
                className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex items-center gap-4">
                  <img
                    src={item.imageUrl}
                    alt={item.name}
                    referrerPolicy="no-referrer"
                    className="w-20 h-16 rounded-xl object-cover bg-[#F4F0EA] shrink-0"
                  />
                  <div>
                    <p className="text-xs text-[#78716C]">
                      {item.category} <span aria-hidden="true">·</span>{' '}
                      <span className={item.isAvailable ? 'text-[#15803D]' : 'text-[#B91C1C]'}>
                        {item.isAvailable ? 'พร้อมขาย' : 'สินค้าหมด'}
                      </span>
                    </p>
                    <h3 className="font-display text-base font-bold text-[#141210]">
                      {item.name} —{' '}
                      <span className="font-mono-num text-[#B91C1C]">฿{item.price}</span>
                    </h3>
                    <p className="text-xs text-[#57534E] line-clamp-1">{item.description}</p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleToggleStock(item)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-lg border cursor-pointer ${
                      item.isAvailable
                        ? 'bg-white border-[#E7E1D7] text-[#141210] hover:bg-[#FEF2F2] hover:text-[#B91C1C]'
                        : 'bg-[#15803D] border-[#15803D] text-white'
                    }`}
                  >
                    {item.isAvailable ? 'ตั้งเป็นหมด' : 'เปิดขาย'}
                  </button>
                  <button
                    type="button"
                    onClick={() => openMenuEditor(item)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-[#FAF8F5] border border-[#E7E1D7] rounded-lg hover:border-[#141210] cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>แก้ไข</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteMenu(item)}
                    aria-label="ลบเมนู"
                    className="p-2 text-[#78716C] hover:text-[#B91C1C] rounded-lg cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: SALES ANALYTICS */}
      {adminTab === 'analytics' && analytics && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-[#E7E1D7] rounded-2xl p-5">
              <p className="text-xs text-[#78716C]">ยอดขายวันนี้</p>
              <p className="font-mono-num tabular-nums text-2xl font-bold text-[#141210] mt-1">
                ฿{analytics.todayRevenue.toLocaleString()}
              </p>
            </div>
            <div className="bg-white border border-[#E7E1D7] rounded-2xl p-5">
              <p className="text-xs text-[#78716C]">ยอดขายเดือนนี้</p>
              <p className="font-mono-num tabular-nums text-2xl font-bold text-[#B91C1C] mt-1">
                ฿{analytics.monthRevenue.toLocaleString()}
              </p>
            </div>
            <div className="bg-white border border-[#E7E1D7] rounded-2xl p-5">
              <p className="text-xs text-[#78716C]">จำนวนชามที่ขายได้ทั้งหมด</p>
              <p className="font-mono-num tabular-nums text-2xl font-bold text-[#141210] mt-1">
                {analytics.totalBowls.toLocaleString()} ชาม
              </p>
            </div>
            <div className="bg-white border border-[#E7E1D7] rounded-2xl p-5">
              <p className="text-xs text-[#78716C]">ออเดอร์ทั้งหมด / กำลังทำ</p>
              <p className="font-mono-num tabular-nums text-2xl font-bold text-[#141210] mt-1">
                {analytics.totalOrders} / {analytics.activeOrders}
              </p>
            </div>
          </div>

          <div className="bg-white border border-[#E7E1D7] rounded-2xl p-6">
            <h3 className="font-display text-lg font-bold text-[#141210] mb-4">
              อันดับเมนูขายดี
            </h3>
            {analytics.topMenus.length === 0 ? (
              <p className="text-sm text-[#57534E]">ยังไม่มีข้อมูลยอดขาย</p>
            ) : (
              <div className="space-y-4">
                {analytics.topMenus.map((m, idx) => {
                  const maxBowls = analytics.topMenus[0]?.bowls || 1;
                  const pct = Math.round((m.bowls / maxBowls) * 100);
                  return (
                    <div key={m.name}>
                      <div className="flex items-center justify-between text-sm mb-1.5">
                        <span className="font-semibold text-[#141210]">
                          {idx + 1}. {m.name}
                        </span>
                        <span className="font-mono-num tabular-nums text-xs sm:text-sm text-[#57534E]">
                          {m.bowls} ชาม · ฿{m.revenue.toLocaleString()}
                        </span>
                      </div>
                      <div className="h-2.5 bg-[#FAF8F5] rounded-full overflow-hidden border border-[#E7E1D7]">
                        <div
                          className="h-full bg-[#B91C1C] rounded-full"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: STORE & LINE SETTINGS */}
      {adminTab === 'settings' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleSaveSettings}
            className="lg:col-span-6 bg-white border border-[#E7E1D7] rounded-2xl p-6 space-y-4"
          >
            <h2 className="font-display text-lg font-bold text-[#141210]">
              ตั้งค่า PromptPay & แจ้งเตือน LINE Messaging API
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#141210] mb-1">
                  เบอร์/รหัส PromptPay รับเงิน
                </label>
                <input
                  type="text"
                  value={promptpayId}
                  onChange={(e) => setPromptpayId(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm font-mono-num bg-[#FAF8F5] border border-[#E7E1D7] rounded-xl"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#141210] mb-1">
                  ชื่อบัญชี PromptPay
                </label>
                <input
                  type="text"
                  value={promptpayName}
                  onChange={(e) => setPromptpayName(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm bg-[#FAF8F5] border border-[#E7E1D7] rounded-xl"
                />
              </div>
            </div>

            <div className="pt-3 border-t border-[#E7E1D7] space-y-3">
              <p className="text-xs font-semibold text-[#B91C1C]">
                การเชื่อมต่อ LINE Messaging API
              </p>
              {usingEnvLine && (
                <p className="text-xs text-[#15803D]">
                  ระบบกำลังใช้ค่า LINE Token จาก Environment Secrets ของเซิร์ฟเวอร์อยู่
                </p>
              )}
              <div>
                <label className="block text-xs font-semibold text-[#141210] mb-1">
                  LINE Channel Access Token {lineTokenPreview ? `(บันทึกไว้: ${lineTokenPreview})` : ''}
                </label>
                <input
                  type="password"
                  value={lineTokenInput}
                  onChange={(e) => setLineTokenInput(e.target.value)}
                  placeholder="วาง Channel Access Token ใหม่เพื่ออัปเดต"
                  className="w-full px-3.5 py-2 text-sm bg-[#FAF8F5] border border-[#E7E1D7] rounded-xl"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#141210] mb-1">
                  LINE User ID / Group ID ผู้รับแจ้งเตือน
                </label>
                <input
                  type="text"
                  value={lineTargetId}
                  onChange={(e) => setLineTargetId(e.target.value)}
                  placeholder="เช่น Uxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
                  className="w-full px-3.5 py-2 text-sm font-mono-num bg-[#FAF8F5] border border-[#E7E1D7] rounded-xl"
                />
              </div>

              <label className="flex items-center gap-2 text-sm text-[#141210] cursor-pointer">
                <input
                  type="checkbox"
                  checked={notifyOnCreate}
                  onChange={(e) => setNotifyOnCreate(e.target.checked)}
                />
                <span>แจ้งเตือนเข้า LINE ทันทีเมื่อลูกค้าสั่งซื้อสำเร็จ</span>
              </label>
              <label className="flex items-center gap-2 text-sm text-[#141210] cursor-pointer">
                <input
                  type="checkbox"
                  checked={notifyOnComplete}
                  onChange={(e) => setNotifyOnComplete(e.target.checked)}
                />
                <span>แจ้งเตือนเข้า LINE เมื่อออเดอร์เสร็จสมบูรณ์</span>
              </label>
            </div>

            <div className="pt-2 flex flex-wrap gap-2">
              <button
                type="submit"
                className="px-5 py-2.5 text-sm font-semibold bg-[#141210] hover:bg-[#B91C1C] text-white rounded-xl cursor-pointer"
              >
                บันทึกการตั้งค่า
              </button>
              <button
                type="button"
                onClick={handleTestLine}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold bg-[#15803D] hover:bg-[#166534] text-white rounded-xl cursor-pointer"
              >
                <Send className="w-4 h-4" />
                <span>ทดสอบส่งข้อความ LINE</span>
              </button>
            </div>
          </form>

          {/* LINE Logs */}
          <div className="lg:col-span-6 bg-white border border-[#E7E1D7] rounded-2xl p-6">
            <h3 className="font-display text-lg font-bold text-[#141210] mb-3">
              ประวัติการส่งแจ้งเตือน LINE ล่าสุด
            </h3>
            {lineLogs.length === 0 ? (
              <p className="text-sm text-[#57534E]">ยังไม่มีประวัติการแจ้งเตือน</p>
            ) : (
              <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
                {lineLogs.map((log) => (
                  <div
                    key={log.id}
                    className="p-3.5 rounded-xl bg-[#FAF8F5] border border-[#E7E1D7] text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono-num font-bold text-[#141210]">
                        {log.orderCode} · {log.eventType}
                      </span>
                      <span
                        className={`font-semibold ${
                          log.status === 'sent'
                            ? 'text-[#15803D]'
                            : log.status === 'failed'
                            ? 'text-[#B91C1C]'
                            : 'text-[#B45309]'
                        }`}
                      >
                        {log.status === 'sent'
                          ? 'ส่งสำเร็จ'
                          : log.status === 'failed'
                          ? 'ส่งไม่สำเร็จ'
                          : 'รอตั้งค่า Token'}
                      </span>
                    </div>
                    <pre className="whitespace-pre-wrap font-sans text-[#57534E] text-xs leading-relaxed">
                      {log.message}
                    </pre>
                    {log.errorDetail && (
                      <p className="text-[#B91C1C]">{log.errorDetail}</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Slip Image Viewer Modal */}
      {slipPreview && (
        <div
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
          onClick={() => setSlipPreview(null)}
        >
          <div
            className="bg-white rounded-2xl p-4 max-w-md w-full"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#E7E1D7]">
              <h3 className="font-display font-bold text-[#141210]">สลิปโอนเงิน PromptPay</h3>
              <button type="button" onClick={() => setSlipPreview(null)} className="cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <img
              src={slipPreview}
              alt="สลิปโอนเงิน"
              className="mt-3 w-full max-h-[70vh] object-contain rounded-xl"
            />
          </div>
        </div>
      )}

      {/* Add/Edit Menu Modal */}
      {editingMenu && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveMenu}
            className="bg-white rounded-2xl border border-[#E7E1D7] max-w-md w-full p-6 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-[#E7E1D7] pb-3">
              <h3 className="font-display text-lg font-bold text-[#141210]">
                {editingMenu.id ? 'แก้ไขเมนูอาหาร' : 'เพิ่มเมนูอาหารใหม่'}
              </h3>
              <button type="button" onClick={() => setEditingMenu(null)} className="cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">ชื่อเมนู</label>
              <input
                type="text"
                required
                value={menuFormName}
                onChange={(e) => setMenuFormName(e.target.value)}
                className="w-full px-3.5 py-2 text-sm bg-[#FAF8F5] border border-[#E7E1D7] rounded-xl"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">ราคา (บาท)</label>
                <input
                  type="number"
                  required
                  min={1}
                  value={menuFormPrice}
                  onChange={(e) => setMenuFormPrice(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm font-mono-num bg-[#FAF8F5] border border-[#E7E1D7] rounded-xl"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">หมวดหมู่</label>
                <input
                  type="text"
                  required
                  value={menuFormCat}
                  onChange={(e) => setMenuFormCat(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm bg-[#FAF8F5] border border-[#E7E1D7] rounded-xl"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">คำอธิบายเมนู</label>
              <textarea
                rows={2}
                value={menuFormDesc}
                onChange={(e) => setMenuFormDesc(e.target.value)}
                className="w-full px-3.5 py-2 text-sm bg-[#FAF8F5] border border-[#E7E1D7] rounded-xl"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">รูปภาพอาหาร</label>
              <div className="flex items-center gap-3">
                <img
                  src={menuFormImg}
                  alt="ตัวอย่างรูปเมนู"
                  className="w-16 h-12 rounded-lg object-cover border border-[#E7E1D7]"
                />
                <label className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-[#FAF8F5] border border-[#E7E1D7] rounded-xl cursor-pointer hover:border-[#141210]">
                  <Upload className="w-3.5 h-3.5" />
                  <span>อัปโหลดรูปภาพ</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handleMenuImageUpload}
                    className="sr-only"
                  />
                </label>
              </div>
            </div>

            <div className="pt-2 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingMenu(null)}
                className="px-4 py-2 text-sm font-semibold border border-[#E7E1D7] rounded-xl cursor-pointer"
              >
                ยกเลิก
              </button>
              <button
                type="submit"
                disabled={menuSaving}
                className="px-5 py-2 text-sm font-semibold bg-[#B91C1C] text-white rounded-xl cursor-pointer"
              >
                {menuSaving ? 'กำลังบันทึก...' : 'บันทึกเมนู'}
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
};
