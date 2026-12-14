import React, { useState } from 'react';
import { Minus, Plus, ShoppingBag, X } from 'lucide-react';
import { MenuItem, NoodleType, SpiceLevel } from '../types';
import { useCart } from '../context/CartContext';

interface BowlCustomizerModalProps {
  menuItem: MenuItem | null;
  onClose: () => void;
  onGoToCheckout: () => void;
}

const NOODLE_OPTIONS: NoodleType[] = [
  'เส้นเล็ก',
  'เส้นใหญ่',
  'เส้นหมี่',
  'บะหมี่',
  'วุ้นเส้น',
];

const SPICE_OPTIONS: SpiceLevel[] = [
  'ไม่เผ็ด',
  'เผ็ดน้อย',
  'เผ็ดกลาง',
  'เผ็ดมาก',
];

const QUICK_NOTES = [
  'ไม่ใส่ผัก',
  'ไม่ใส่กระเทียมเจียว',
  'ไม่ใส่ถั่วงอก',
  'ไม่ใส่ตับ/เครื่องใน',
  'ขอช้อนส้อมเพิ่ม',
];

export const BowlCustomizerModal: React.FC<BowlCustomizerModalProps> = ({
  menuItem,
  onClose,
  onGoToCheckout,
}) => {
  const { addItem } = useCart();
  const [noodleType, setNoodleType] = useState<NoodleType>('เส้นเล็ก');
  const [spiceLevel, setSpiceLevel] = useState<SpiceLevel>('เผ็ดกลาง');
  const [selectedQuickNotes, setSelectedQuickNotes] = useState<string[]>([]);
  const [customNote, setCustomNote] = useState('');
  const [quantity, setQuantity] = useState(1);

  if (!menuItem) return null;

  const toggleQuickNote = (note: string) => {
    setSelectedQuickNotes((prev) =>
      prev.includes(note) ? prev.filter((n) => n !== note) : [...prev, note]
    );
  };

  const buildNotesString = () => {
    const parts = [...selectedQuickNotes];
    if (customNote.trim()) parts.push(customNote.trim());
    return parts.join(', ');
  };

  const handleConfirm = (openCartAfter: boolean) => {
    addItem({
      menuItem,
      noodleType,
      spiceLevel,
      notes: buildNotesString(),
      quantity,
    });
    onClose();
    if (openCartAfter) {
      onGoToCheckout();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-[2px] p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="customize-bowl-title"
    >
      <div className="bg-white w-full sm:max-w-lg rounded-t-2xl sm:rounded-2xl border border-[#E7E1D7] max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 p-5 border-b border-[#E7E1D7]">
          <div>
            <p className="text-xs text-[#78716C]">{menuItem.category}</p>
            <h3
              id="customize-bowl-title"
              className="font-display text-xl font-bold text-[#141210]"
            >
              {menuItem.name}
            </h3>
            <p className="font-mono-num tabular-nums text-base font-bold text-[#B91C1C] mt-0.5">
              ฿{menuItem.price} / ชาม
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดหน้าต่าง"
            className="p-2 text-[#57534E] hover:text-[#141210] hover:bg-[#F4F0EA] rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable options */}
        <div className="p-5 space-y-6 overflow-y-auto">
          {/* Noodle Type */}
          <div>
            <label className="block text-sm font-semibold text-[#141210] mb-2.5">
              1. เลือกประเภทเส้น
            </label>
            <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
              {NOODLE_OPTIONS.map((noodle) => (
                <button
                  key={noodle}
                  type="button"
                  onClick={() => setNoodleType(noodle)}
                  className={`py-2.5 px-2 text-xs sm:text-sm font-medium rounded-xl border transition-colors cursor-pointer whitespace-nowrap ${
                    noodleType === noodle
                      ? 'bg-[#141210] text-white border-[#141210]'
                      : 'bg-[#FAF8F5] text-[#141210] border-[#E7E1D7] hover:border-[#141210]'
                  }`}
                >
                  {noodle}
                </button>
              ))}
            </div>
          </div>

          {/* Spice Level */}
          <div>
            <label className="block text-sm font-semibold text-[#141210] mb-2.5">
              2. ระดับความเผ็ด
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {SPICE_OPTIONS.map((spice) => (
                <button
                  key={spice}
                  type="button"
                  onClick={() => setSpiceLevel(spice)}
                  className={`py-2.5 px-3 text-xs sm:text-sm font-medium rounded-xl border transition-colors cursor-pointer whitespace-nowrap ${
                    spiceLevel === spice
                      ? 'bg-[#B91C1C] text-white border-[#B91C1C]'
                      : 'bg-[#FAF8F5] text-[#141210] border-[#E7E1D7] hover:border-[#B91C1C]'
                  }`}
                >
                  {spice}
                </button>
              ))}
            </div>
          </div>

          {/* Quick Notes & Custom Note */}
          <div>
            <label className="block text-sm font-semibold text-[#141210] mb-2.5">
              3. หมายเหตุเพิ่มเติม (เลือกได้หลายข้อ)
            </label>
            <div className="flex flex-wrap gap-2 mb-3">
              {QUICK_NOTES.map((note) => {
                const active = selectedQuickNotes.includes(note);
                return (
                  <button
                    key={note}
                    type="button"
                    onClick={() => toggleQuickNote(note)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-[#FEF3C7] text-[#92400E] border-[#F59E0B]'
                        : 'bg-white text-[#57534E] border-[#E7E1D7] hover:border-[#A8A29E]'
                    }`}
                  >
                    {note}
                  </button>
                );
              })}
            </div>
            <input
              type="text"
              value={customNote}
              onChange={(e) => setCustomNote(e.target.value)}
              placeholder="พิมพ์หมายเหตุเพิ่มเติม เช่น แยกน้ำซุป, น้ำน้อย..."
              maxLength={120}
              className="w-full px-3.5 py-2.5 text-sm bg-[#FAF8F5] border border-[#E7E1D7] rounded-xl focus:outline-none focus:border-[#141210]"
            />
          </div>

          {/* Quantity Stepper */}
          <div className="flex items-center justify-between pt-2 border-t border-[#E7E1D7]">
            <span className="text-sm font-semibold text-[#141210]">จำนวนชาม</span>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                aria-label="ลดจำนวน"
                className="w-10 h-10 flex items-center justify-center rounded-xl border border-[#E7E1D7] hover:bg-[#F4F0EA] text-[#141210] cursor-pointer"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="font-mono-num tabular-nums text-lg font-bold w-8 text-center">
                {quantity}
              </span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(30, q + 1))}
                aria-label="เพิ่มจำนวน"
                className="w-10 h-10 flex items-center justify-center rounded-xl border border-[#E7E1D7] hover:bg-[#F4F0EA] text-[#141210] cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Footer Loop Actions (Order more OR Go to Checkout) */}
        <div className="p-4 sm:p-5 border-t border-[#E7E1D7] bg-[#FAF8F5] flex flex-col sm:flex-row gap-2.5">
          <button
            type="button"
            onClick={() => handleConfirm(false)}
            className="flex-1 py-3 px-4 text-sm font-semibold bg-white border border-[#141210] text-[#141210] hover:bg-[#EFECE6] rounded-xl transition-colors cursor-pointer whitespace-nowrap"
          >
            เพิ่ม & สั่งเมนูอื่นเพิ่ม
          </button>
          <button
            type="button"
            onClick={() => handleConfirm(true)}
            className="flex-1 inline-flex items-center justify-center gap-2 py-3 px-4 text-sm font-semibold bg-[#B91C1C] hover:bg-[#991B1B] text-white rounded-xl transition-colors cursor-pointer whitespace-nowrap"
          >
            <ShoppingBag className="w-4 h-4" />
            <span className="tabular-nums">
              สั่ง & ชำระเงิน (฿{menuItem.price * quantity})
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
