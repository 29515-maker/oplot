import { relations } from 'drizzle-orm';
import {
  boolean,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email'),
  phone: text('phone'),
  passwordHash: text('password_hash'),
  name: text('name').notNull(),
  role: text('role').notNull().default('customer'), // 'customer' | 'admin'
  points: integer('points').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const menuItems = pgTable('menu_items', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  description: text('description').notNull(),
  price: integer('price').notNull(),
  category: text('category').notNull().default('ก๋วยเตี๋ยว'),
  imageUrl: text('image_url').notNull(),
  isAvailable: boolean('is_available').notNull().default(true),
  sortOrder: integer('sort_order').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const orders = pgTable('orders', {
  id: serial('id').primaryKey(),
  orderCode: text('order_code').notNull().unique(),
  userId: integer('user_id').references(() => users.id, { onDelete: 'set null' }),
  customerName: text('customer_name').notNull(),
  customerPhone: text('customer_phone').notNull(),
  orderType: text('order_type').notNull(), // 'dine_in' | 'takeaway'
  tableNumber: text('table_number'),
  paymentMethod: text('payment_method').notNull(), // 'promptpay' | 'cash'
  paymentStatus: text('payment_status').notNull().default('pending'), // 'pending' | 'paid'
  slipImageUrl: text('slip_image_url'),
  status: text('status').notNull().default('pending'), // 'pending' | 'cooking' | 'ready' | 'completed' | 'cancelled'
  totalAmount: integer('total_amount').notNull(),
  pointsEarned: integer('points_earned').notNull().default(0),
  lineNotified: boolean('line_notified').notNull().default(false),
  lineNotifiedAt: timestamp('line_notified_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const orderItems = pgTable('order_items', {
  id: serial('id').primaryKey(),
  orderId: integer('order_id')
    .references(() => orders.id, { onDelete: 'cascade' })
    .notNull(),
  menuItemId: integer('menu_item_id').references(() => menuItems.id, {
    onDelete: 'set null',
  }),
  menuName: text('menu_name').notNull(),
  unitPrice: integer('unit_price').notNull(),
  quantity: integer('quantity').notNull(),
  noodleType: text('noodle_type').notNull(),
  spiceLevel: text('spice_level').notNull(),
  notes: text('notes').notNull().default(''),
  subtotal: integer('subtotal').notNull(),
});

export const shopSettings = pgTable('shop_settings', {
  id: serial('id').primaryKey(),
  promptpayId: text('promptpay_id').notNull().default('0812345678'),
  promptpayName: text('promptpay_name').notNull().default('นายไผ่ทอง ราษีทอง'),
  lineChannelAccessToken: text('line_channel_access_token').notNull().default(''),
  lineTargetId: text('line_target_id').notNull().default(''),
  lineNotifyOnCreate: boolean('line_notify_on_create').notNull().default(true),
  lineNotifyOnComplete: boolean('line_notify_on_complete').notNull().default(true),
  adminPasswordHash: text('admin_password_hash').notNull().default(''),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const lineLogs = pgTable('line_logs', {
  id: serial('id').primaryKey(),
  orderId: integer('order_id').references(() => orders.id, { onDelete: 'set null' }),
  orderCode: text('order_code').notNull(),
  eventType: text('event_type').notNull(), // 'order_created' | 'order_completed' | 'test'
  message: text('message').notNull(),
  status: text('status').notNull(), // 'sent' | 'skipped_unconfigured' | 'failed'
  errorDetail: text('error_detail'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const usersRelations = relations(users, ({ many }) => ({
  orders: many(orders),
}));

export const ordersRelations = relations(orders, ({ one, many }) => ({
  user: one(users, {
    fields: [orders.userId],
    references: [users.id],
  }),
  items: many(orderItems),
  lineLogs: many(lineLogs),
}));

export const orderItemsRelations = relations(orderItems, ({ one }) => ({
  order: one(orders, {
    fields: [orderItems.orderId],
    references: [orders.id],
  }),
  menuItem: one(menuItems, {
    fields: [orderItems.menuItemId],
    references: [menuItems.id],
  }),
}));

export const lineLogsRelations = relations(lineLogs, ({ one }) => ({
  order: one(orders, {
    fields: [lineLogs.orderId],
    references: [orders.id],
  }),
}));
