import React, { useState } from 'react';
import { Menu, ShoppingBag, X } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';

export type ActiveTab = 'store' | 'track' | 'profile' | 'admin';

interface NavbarProps {
  activeTab: ActiveTab;
  onNavigate: (tab: ActiveTab, sectionId?: string) => void;
  onOpenCart: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  onNavigate,
  onOpenCart,
}) => {
  const { totalBowls } = useCart();
  const { user } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNav = (tab: ActiveTab, sectionId?: string) => {
    setMobileOpen(false);
    onNavigate(tab, sectionId);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#FAF8F5]/95 backdrop-blur-sm border-b border-[#E7E1D7]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 md:gap-8">
        {/* Zone 1: Single-element brand wordmark */}
        <button
          type="button"
          onClick={() => handleNav('store')}
          className="font-display text-lg sm:text-xl font-bold tracking-tight text-[#141210] whitespace-nowrap shrink-0 cursor-pointer hover:text-[#B91C1C] transition-colors"
        >
          ก๋วยเตี๋ยวไผ่ทอง
        </button>

        {/* Zone 2: 4-5 concise single-line text nav links */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#57534E]">
          <button
            type="button"
            onClick={() => handleNav('store', 'menu-section')}
            className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer hover:text-[#141210] ${
              activeTab === 'store' ? 'text-[#141210] font-semibold underline underline-offset-8 decoration-[#B91C1C] decoration-2' : ''
            }`}
          >
            เมนูอาหาร
          </button>
          <button
            type="button"
            onClick={() => handleNav('store', 'craft-section')}
            className="whitespace-nowrap shrink-0 transition-colors cursor-pointer hover:text-[#141210]"
          >
            จุดเด่นร้าน
          </button>
          <button
            type="button"
            onClick={() => handleNav('track')}
            className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer hover:text-[#141210] ${
              activeTab === 'track' ? 'text-[#141210] font-semibold underline underline-offset-8 decoration-[#B91C1C] decoration-2' : ''
            }`}
          >
            ติดตามออเดอร์
          </button>
          <button
            type="button"
            onClick={() => handleNav('profile')}
            className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer hover:text-[#141210] ${
              activeTab === 'profile' ? 'text-[#141210] font-semibold underline underline-offset-8 decoration-[#B91C1C] decoration-2' : ''
            }`}
          >
            {user ? 'บัญชีสมาชิก' : 'เข้าสู่ระบบ'}
          </button>
          <button
            type="button"
            onClick={() => handleNav('admin')}
            className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer hover:text-[#B91C1C] ${
              activeTab === 'admin' ? 'text-[#B91C1C] font-semibold underline underline-offset-8 decoration-[#B91C1C] decoration-2' : ''
            }`}
          >
            หลังบ้าน
          </button>
        </nav>

        {/* Zone 3: Single Primary Action */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenCart}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#B91C1C] hover:bg-[#991B1B] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>ตะกร้า</span>
            <span className="font-mono-num tabular-nums">({totalBowls})</span>
          </button>
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="เปิดเมนูนำทาง"
            className="md:hidden p-2 text-[#141210] hover:bg-[#EFECE6] rounded-lg transition-colors cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-[#E7E1D7] bg-[#FAF8F5] px-4 py-3 flex flex-col gap-1">
          <button
            type="button"
            onClick={() => handleNav('store', 'menu-section')}
            className="text-left px-3 py-2.5 text-sm font-medium text-[#141210] hover:bg-[#EFECE6] rounded-lg"
          >
            เมนูอาหาร
          </button>
          <button
            type="button"
            onClick={() => handleNav('store', 'craft-section')}
            className="text-left px-3 py-2.5 text-sm font-medium text-[#141210] hover:bg-[#EFECE6] rounded-lg"
          >
            จุดเด่นร้าน
          </button>
          <button
            type="button"
            onClick={() => handleNav('track')}
            className="text-left px-3 py-2.5 text-sm font-medium text-[#141210] hover:bg-[#EFECE6] rounded-lg"
          >
            ติดตามออเดอร์
          </button>
          <button
            type="button"
            onClick={() => handleNav('profile')}
            className="text-left px-3 py-2.5 text-sm font-medium text-[#141210] hover:bg-[#EFECE6] rounded-lg"
          >
            {user ? `บัญชีสมาชิก (${user.name})` : 'สมาชิก / เข้าสู่ระบบ'}
          </button>
          <button
            type="button"
            onClick={() => handleNav('admin')}
            className="text-left px-3 py-2.5 text-sm font-medium text-[#B91C1C] hover:bg-[#EFECE6] rounded-lg"
          >
            ระบบหลังบ้าน (เจ้าของร้าน)
          </button>
        </div>
      )}
    </header>
  );
};
