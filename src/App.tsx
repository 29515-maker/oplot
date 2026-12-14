import React, { useCallback, useEffect, useState } from 'react';
import { ShoppingBag } from 'lucide-react';
import { AuthProvider } from './context/AuthContext';
import { CartProvider, useCart } from './context/CartContext';
import { ActiveTab, Navbar } from './components/Navbar';
import { MenuSection } from './components/MenuSection';
import { BowlCustomizerModal } from './components/BowlCustomizerModal';
import { CartCheckoutDrawer } from './components/CartCheckoutDrawer';
import { OrderTrackingView } from './components/OrderTrackingView';
import { AuthAndProfileView } from './components/AuthAndProfileView';
import { AdminDashboardView } from './components/AdminDashboardView';
import { MenuItem, OrderRecord, ShopPublicInfo } from './types';

function getInitialTabFromPath(): ActiveTab {
  const path = window.location.pathname.toLowerCase();
  if (path.startsWith('/admin')) return 'admin';
  if (path.startsWith('/profile')) return 'profile';
  if (path.startsWith('/track')) return 'track';
  return 'store';
}

const MainAppShell: React.FC = () => {
  const { totalBowls, totalAmount } = useCart();

  const [activeTab, setActiveTab] = useState<ActiveTab>(getInitialTabFromPath);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [menuLoading, setMenuLoading] = useState(true);
  const [menuError, setMenuError] = useState<string | null>(null);
  const [shopInfo, setShopInfo] = useState<ShopPublicInfo | null>(null);

  const [customizingItem, setCustomizingItem] = useState<MenuItem | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [trackedOrder, setTrackedOrder] = useState<OrderRecord | null>(null);
  const [lastLineStatus, setLastLineStatus] = useState<string | null>(null);

  const loadMenu = useCallback(async () => {
    setMenuLoading(true);
    setMenuError(null);
    try {
      const res = await fetch('/api/menu');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'โหลดเมนูไม่สำเร็จ');
      setMenuItems(data.items || []);
    } catch (err: unknown) {
      setMenuError(err instanceof Error ? err.message : 'ไม่สามารถโหลดเมนูได้');
    } finally {
      setMenuLoading(false);
    }
  }, []);

  const loadShopInfo = useCallback(async () => {
    try {
      const res = await fetch('/api/shop-info');
      if (res.ok) {
        const data = await res.json();
        setShopInfo(data);
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    loadMenu();
    loadShopInfo();
  }, [loadMenu, loadShopInfo]);

  useEffect(() => {
    const onPopState = () => setActiveTab(getInitialTabFromPath());
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = (tab: ActiveTab, sectionId?: string) => {
    setActiveTab(tab);
    const nextPath = tab === 'store' ? '/' : `/${tab}`;
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }
    if (tab === 'store' && sectionId) {
      window.setTimeout(() => {
        const el = document.getElementById(sectionId);
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleOrderCreated = (order: OrderRecord, lineStatus: string) => {
    setTrackedOrder(order);
    setLastLineStatus(lineStatus);
    navigate('track');
  };

  const handleTrackFromProfile = (order: OrderRecord) => {
    setTrackedOrder(order);
    setLastLineStatus(null);
    navigate('track');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F5] text-[#141210]">
      <Navbar
        activeTab={activeTab}
        onNavigate={navigate}
        onOpenCart={() => setCartOpen(true)}
      />

      <main className="flex-1">
        {activeTab === 'store' && (
          <MenuSection
            menuItems={menuItems}
            loading={menuLoading}
            error={menuError}
            onRetry={loadMenu}
            onSelectMenu={(item) => setCustomizingItem(item)}
          />
        )}

        {activeTab === 'track' && (
          <OrderTrackingView
            initialOrder={trackedOrder}
            initialLineStatus={lastLineStatus}
            onBackToMenu={() => navigate('store', 'menu-section')}
          />
        )}

        {activeTab === 'profile' && (
          <AuthAndProfileView
            onTrackOrder={handleTrackFromProfile}
            onGoAdmin={() => navigate('admin')}
          />
        )}

        {activeTab === 'admin' && (
          <AdminDashboardView
            shopInfo={shopInfo}
            menuItems={menuItems}
            onRefreshMenu={loadMenu}
            onRefreshShopInfo={loadShopInfo}
          />
        )}
      </main>

      {/* Mobile Bottom Cart Bar (<= 15% mobile viewport height, only when cart has items) */}
      {totalBowls > 0 && activeTab === 'store' && !cartOpen && !customizingItem && (
        <div className="md:hidden fixed bottom-3 left-4 right-4 z-30">
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="w-full py-3 px-4 bg-[#B91C1C] text-white rounded-xl shadow-lg flex items-center justify-between text-sm font-semibold cursor-pointer"
          >
            <span className="inline-flex items-center gap-2">
              <ShoppingBag className="w-4 h-4" />
              <span>ดูตะกร้า ({totalBowls} ชาม)</span>
            </span>
            <span className="font-mono-num tabular-nums">฿{totalAmount}</span>
          </button>
        </div>
      )}

      {/* Quiet Domain Footer */}
      <footer className="border-t border-[#E7E1D7] bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs sm:text-sm text-[#57534E]">
          <p>
            <span className="font-display font-semibold text-[#141210]">ก๋วยเตี๋ยวไผ่ทอง</span>{' '}
            <span aria-hidden="true">·</span> โดย นายไผ่ทอง ราษีทอง{' '}
            <span aria-hidden="true">·</span> ตลาดนัดโรงเรียน / ชุมชนใกล้เคียง
          </p>
          <p>อร่อย สดใหม่ ใส่ใจทุกชาม</p>
        </div>
      </footer>

      <BowlCustomizerModal
        menuItem={customizingItem}
        onClose={() => setCustomizingItem(null)}
        onGoToCheckout={() => setCartOpen(true)}
      />

      <CartCheckoutDrawer
        isOpen={cartOpen}
        onClose={() => setCartOpen(false)}
        shopInfo={shopInfo}
        onOrderCreated={handleOrderCreated}
      />
    </div>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <CartProvider>
        <MainAppShell />
      </CartProvider>
    </AuthProvider>
  );
}
