import React, { useMemo, useState } from 'react';
import { ArrowRight, Plus, Soup } from 'lucide-react';
import { MenuItem } from '../types';

interface MenuSectionProps {
  menuItems: MenuItem[];
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  onSelectMenu: (item: MenuItem) => void;
}

const HERO_IMAGE = '/src/assets/images/hero_pai_thong_noodles_1796006555412.jpg';

export const MenuSection: React.FC<MenuSectionProps> = ({
  menuItems,
  loading,
  error,
  onRetry,
  onSelectMenu,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('ทั้งหมด');
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [failedImages, setFailedImages] = useState<Record<number, boolean>>({});

  const categories = useMemo(() => {
    const unique = Array.from(new Set(menuItems.map((m) => m.category)));
    return ['ทั้งหมด', ...unique];
  }, [menuItems]);

  const filteredItems = useMemo(() => {
    if (selectedCategory === 'ทั้งหมด') return menuItems;
    return menuItems.filter((item) => item.category === selectedCategory);
  }, [menuItems, selectedCategory]);

  const scrollToMenu = () => {
    const el = document.getElementById('menu-section');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div>
      {/* Hero Split Section */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-8 pb-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* Left Copy Column */}
          <div className="lg:col-span-6 bg-[#141210] text-[#FAF8F5] rounded-2xl p-7 sm:p-10 flex flex-col justify-between">
            <div>
              <p className="text-xs sm:text-sm text-[#F59E0B] font-medium tracking-wide">
                ตลาดนัดโรงเรียน <span aria-hidden="true">·</span> ชุมชนใกล้เคียง <span aria-hidden="true">·</span> โดย นายไผ่ทอง ราษีทอง
              </p>
              <h1
                className="font-display mt-4 text-3xl sm:text-5xl font-bold leading-tight text-white"
                style={{ textWrap: 'balance' }}
              >
                ก๋วยเตี๋ยวไผ่ทอง
                <span className="block text-[#F59E0B] mt-1">
                  อร่อย สดใหม่ ใส่ใจทุกชาม
                </span>
              </h1>
              <p className="mt-5 text-base text-[#D6D3CD] leading-relaxed max-w-xl">
                น้ำซุปกระดูกเคี่ยวหอมกรุ่นทุกเช้า วัตถุดิบสดใหม่ สะอาด ปลอดภัย ราคาเป็นกันเอง
                เลือกเส้นและระดับความเผ็ดได้ตามใจ สั่งล่วงหน้าหรือสแกนสั่งที่โต๊ะได้ทันที
              </p>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={scrollToMenu}
                className="inline-flex items-center gap-2 px-6 py-3 text-sm sm:text-base font-semibold bg-[#B91C1C] hover:bg-[#991B1B] text-white rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>สั่งอาหารทันที</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <span className="text-sm text-[#A8A29E] tabular-nums">
                ราคาเริ่มต้น ฿40 · ปรุงสดชามต่อชาม
              </span>
            </div>
          </div>

          {/* Right Hero Photography */}
          <div className="lg:col-span-6 rounded-2xl overflow-hidden bg-[#1F1C18] min-h-[260px] sm:min-h-[340px] relative">
            {!heroImgFailed ? (
              <img
                src={HERO_IMAGE}
                alt="ชามก๋วยเตี๋ยวไผ่ทองร้อนๆ พร้อมเครื่องเคียงสดใหม่"
                referrerPolicy="no-referrer"
                onError={() => setHeroImgFailed(true)}
                className="w-full h-full lg:h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center p-8 text-[#F59E0B] bg-gradient-to-br from-[#1F1C18] to-[#141210]">
                <Soup className="w-12 h-12 mb-3" />
                <p className="font-display text-lg font-semibold text-white">ก๋วยเตี๋ยวไผ่ทอง</p>
              </div>
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent pointer-events-none" />
            <div className="absolute bottom-5 left-5 right-5 flex items-end justify-between text-white">
              <div>
                <p className="text-xs text-[#FCD34D] font-medium">สูตรเด็ดประจำชุมชน</p>
                <p className="font-display text-lg font-semibold">
                  เส้นเหนียวนุ่ม · น้ำซุปเข้มข้น
                </p>
              </div>
              <span className="font-mono-num tabular-nums text-sm font-semibold bg-[#141210]/85 px-3 py-1.5 rounded-lg border border-white/15">
                40 – 50 บาท
              </span>
            </div>
          </div>
        </div>

        {/* 4-column Highlights Strip directly below hero */}
        <div
          id="craft-section"
          className="mt-6 grid grid-cols-2 lg:grid-cols-4 gap-4 border border-[#E7E1D7] bg-white rounded-2xl p-5"
        >
          <div className="pr-2">
            <p className="font-display text-sm font-semibold text-[#141210]">
              01. วัตถุดิบสดใหม่
            </p>
            <p className="mt-1 text-xs sm:text-sm text-[#57534E]">
              คัดสรรหมู ไก่ เนื้อ ผักสดวันต่อวัน
            </p>
          </div>
          <div className="pr-2">
            <p className="font-display text-sm font-semibold text-[#141210]">
              02. สะอาด ปลอดภัย
            </p>
            <p className="mt-1 text-xs sm:text-sm text-[#57534E]">
              ลวกสุกร้อนจัดทุกชาม ถูกหลักอนามัย
            </p>
          </div>
          <div className="pr-2">
            <p className="font-display text-sm font-semibold text-[#141210]">
              03. ราคาเป็นกันเอง
            </p>
            <p className="mt-1 text-xs sm:text-sm text-[#57534E]">
              ชามละ 40–50 บาท อิ่มคุ้มสำหรับนักเรียนและชุมชน
            </p>
          </div>
          <div>
            <p className="font-display text-sm font-semibold text-[#141210]">
              04. สั่งง่าย เช็กสถานะได้
            </p>
            <p className="mt-1 text-xs sm:text-sm text-[#57534E]">
              เลือกเส้นและเครื่องปรุงเองได้ พร้อมติดตามคิวสด
            </p>
          </div>
        </div>
      </section>

      {/* Menu Catalog Grid */}
      <section id="menu-section" className="max-w-6xl mx-auto px-4 sm:px-6 pb-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E7E1D7] pb-5">
          <div>
            <p className="text-xs font-medium text-[#B91C1C]">
              รายการแนะนำจากครัวไผ่ทอง
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#141210] mt-1">
              เลือกเมนูก๋วยเตี๋ยวที่ต้องการ
            </h2>
          </div>

          {/* Interactive Category Filter Buttons */}
          <div className="flex items-center gap-1.5 p-1 bg-[#EFECE6] rounded-xl overflow-x-auto">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3.5 py-1.5 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  selectedCategory === cat
                    ? 'bg-white text-[#141210] shadow-xs'
                    : 'text-[#57534E] hover:text-[#141210]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {loading && (
          <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5].map((n) => (
              <div
                key={n}
                className="bg-white border border-[#E7E1D7] rounded-2xl overflow-hidden animate-pulse"
              >
                <div className="aspect-[4/3] bg-[#EFECE6]" />
                <div className="p-5 space-y-3">
                  <div className="h-4 w-24 bg-[#EFECE6] rounded" />
                  <div className="h-5 w-40 bg-[#EFECE6] rounded" />
                  <div className="h-4 w-full bg-[#EFECE6] rounded" />
                </div>
              </div>
            ))}
          </div>
        )}

        {error && !loading && (
          <div className="mt-8 bg-white border border-[#E7E1D7] rounded-2xl p-8 text-center">
            <p className="text-[#B91C1C] font-medium">{error}</p>
            <button
              type="button"
              onClick={onRetry}
              className="mt-4 px-5 py-2 text-sm font-semibold bg-[#141210] text-white rounded-lg hover:bg-[#292524] transition-colors cursor-pointer"
            >
              โหลดเมนูอีกครั้ง
            </button>
          </div>
        )}

        {!loading && !error && filteredItems.length === 0 && (
          <div className="mt-8 bg-white border border-[#E7E1D7] rounded-2xl p-10 text-center text-[#57534E]">
            ไม่พบเมนูในหมวดหมู่นี้
          </div>
        )}

        {!loading && !error && filteredItems.length > 0 && (
          <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredItems.map((item) => {
              const imgFailed = failedImages[item.id];
              return (
                <article
                  key={item.id}
                  className={`group bg-white border border-[#E7E1D7] rounded-2xl overflow-hidden flex flex-col transition-transform duration-200 hover:-translate-y-0.5 ${
                    !item.isAvailable ? 'opacity-70' : ''
                  }`}
                >
                  <div className="aspect-[4/3] bg-[#F4F0EA] overflow-hidden relative">
                    {!imgFailed ? (
                      <img
                        src={item.imageUrl}
                        alt={item.name}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setFailedImages((prev) => ({ ...prev, [item.id]: true }))
                        }
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#F4F0EA] to-[#E7E1D7] text-[#78716C] p-6">
                        <Soup className="w-10 h-10 mb-2 text-[#B91C1C]" />
                        <span className="font-display text-sm font-semibold text-[#141210]">
                          {item.name}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="p-5 flex-1 flex flex-col justify-between">
                    <div>
                      <p className="text-xs text-[#78716C]">
                        {item.category} <span aria-hidden="true">·</span>{' '}
                        <span
                          className={
                            item.isAvailable ? 'text-[#15803D] font-medium' : 'text-[#B91C1C] font-medium'
                          }
                        >
                          {item.isAvailable ? 'พร้อมปรุงสด' : 'สินค้าหมดชั่วคราว'}
                        </span>
                      </p>
                      <div className="mt-1.5 flex items-baseline justify-between gap-3">
                        <h3 className="font-display text-lg font-semibold text-[#141210]">
                          {item.name}
                        </h3>
                        <span className="font-mono-num tabular-nums text-lg font-bold text-[#B91C1C] shrink-0">
                          ฿{item.price}
                        </span>
                      </div>
                      <p className="mt-2 text-sm text-[#57534E] leading-relaxed line-clamp-2">
                        {item.description}
                      </p>
                    </div>

                    <button
                      type="button"
                      disabled={!item.isAvailable}
                      onClick={() => onSelectMenu(item)}
                      className={`mt-5 w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-semibold rounded-xl transition-colors whitespace-nowrap ${
                        item.isAvailable
                          ? 'bg-[#141210] hover:bg-[#B91C1C] text-white cursor-pointer'
                          : 'bg-[#E7E1D7] text-[#78716C] cursor-not-allowed'
                      }`}
                    >
                      <Plus className="w-4 h-4" />
                      <span>{item.isAvailable ? 'เลือกเส้น & สั่งชามนี้' : 'หมดชั่วคราว'}</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
