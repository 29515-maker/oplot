-- PostgreSQL Schema for ร้านก๋วยเตี๋ยวไผ่ทอง (Pai Thong Noodles)

CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  uid TEXT NOT NULL UNIQUE,
  email TEXT,
  phone TEXT,
  password_hash TEXT,
  name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'customer', -- 'customer' | 'admin'
  points INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS menu_items (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT NOT NULL,
  price INTEGER NOT NULL,
  category TEXT NOT NULL DEFAULT 'ก๋วยเตี๋ยว',
  image_url TEXT NOT NULL,
  is_available BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS orders (
  id SERIAL PRIMARY KEY,
  order_code TEXT NOT NULL UNIQUE,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  customer_name TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  order_type TEXT NOT NULL, -- 'dine_in' | 'takeaway'
  table_number TEXT,
  payment_method TEXT NOT NULL, -- 'promptpay' | 'cash'
  payment_status TEXT NOT NULL DEFAULT 'pending', -- 'pending' | 'paid'
  slip_image_url TEXT,
  status TEXT NOT NULL DEFAULT 'pending', -- 'pending' | 'cooking' | 'ready' | 'completed' | 'cancelled'
  total_amount INTEGER NOT NULL,
  points_earned INTEGER NOT NULL DEFAULT 0,
  line_notified BOOLEAN NOT NULL DEFAULT FALSE,
  line_notified_at TIMESTAMP,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS order_items (
  id SERIAL PRIMARY KEY,
  order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  menu_item_id INTEGER REFERENCES menu_items(id) ON DELETE SET NULL,
  menu_name TEXT NOT NULL,
  unit_price INTEGER NOT NULL,
  quantity INTEGER NOT NULL,
  noodle_type TEXT NOT NULL,
  spice_level TEXT NOT NULL,
  notes TEXT NOT NULL DEFAULT '',
  subtotal INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS shop_settings (
  id SERIAL PRIMARY KEY,
  promptpay_id TEXT NOT NULL DEFAULT '0812345678',
  promptpay_name TEXT NOT NULL DEFAULT 'นายไผ่ทอง ราษีทอง',
  line_channel_access_token TEXT NOT NULL DEFAULT '',
  line_target_id TEXT NOT NULL DEFAULT '',
  line_notify_on_create BOOLEAN NOT NULL DEFAULT TRUE,
  line_notify_on_complete BOOLEAN NOT NULL DEFAULT TRUE,
  admin_password_hash TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS line_logs (
  id SERIAL PRIMARY KEY,
  order_id INTEGER REFERENCES orders(id) ON DELETE SET NULL,
  order_code TEXT NOT NULL,
  event_type TEXT NOT NULL, -- 'order_created' | 'order_completed' | 'test'
  message TEXT NOT NULL,
  status TEXT NOT NULL, -- 'sent' | 'skipped_unconfigured' | 'failed'
  error_detail TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Seed 5 Signature Menu Items
INSERT INTO menu_items (name, description, price, category, image_url, is_available, sort_order)
SELECT v.name, v.description, v.price, v.category, v.image_url, TRUE, v.sort_order
FROM (VALUES
  ('ก๋วยเตี๋ยวหมู', 'น้ำซุปกระดูกหมูเคี่ยวนาน หอมกลมกล่อม หมูนุ่ม ลูกชิ้นหมูแท้ และหมูสับสดใหม่ทุกเช้า', 40, 'น้ำใส', '/src/assets/images/menu_pork_noodle_1796006555096.jpg', 1),
  ('ก๋วยเตี๋ยวไก่', 'ไก่ตุ๋นเปื่อยนุ่มและอกไก่ฉีก น้ำซุปใสหอมรากผักชี กระเทียมเจียวทำเอง สดสะอาด', 40, 'น้ำใส', '/src/assets/images/menu_chicken_noodle_1796006555322.jpg', 2),
  ('ก๋วยเตี๋ยวเนื้อ', 'เนื้อตุ๋นสมุนไพรไทยเปื่อยละลายในปาก พร้อมลูกชิ้นเนื้อแท้และผักบุ้งกรอบ น้ำซุปเข้มข้น', 45, 'น้ำตก/ตุ๋น', '/src/assets/images/menu_beef_noodle_1796006555686.jpg', 3),
  ('ก๋วยเตี๋ยวต้มยำ', 'ต้มยำสูตรมะนาวสดแท้ พริกคั่วเอง ถั่วลิสงคั่วใหม่หอมกรุ่น รสจัดจ้านถึงเครื่อง', 45, 'ต้มยำ', '/src/assets/images/menu_tomyum_noodle_1796006555606.jpg', 4),
  ('ก๋วยเตี๋ยวเย็นตาโฟ', 'ซอสเย็นตาโฟเต้าหู้ยี้สูตรโฮมเมด สีชมพูสวยจากธรรมชาติ เครื่องแน่น ปลาหมึกกรอบ ลูกชิ้นปลา เต้าหู้ทอด', 50, 'เย็นตาโฟ', '/src/assets/images/menu_yentafo_noodle_1796006555946.jpg', 5)
) AS v(name, description, price, category, image_url, sort_order)
WHERE NOT EXISTS (SELECT 1 FROM menu_items);
