import { db } from '../db/index.ts';
import { lineLogs, orders, shopSettings } from '../db/schema.ts';
import { eq } from 'drizzle-orm';

export interface OrderNotificationPayload {
  orderId: number;
  orderCode: string;
  customerName: string;
  customerPhone: string;
  orderType: string;
  tableNumber: string | null;
  paymentMethod: string;
  paymentStatus: string;
  totalAmount: number;
  status: string;
  items: Array<{
    menuName: string;
    noodleType: string;
    spiceLevel: string;
    notes: string;
    quantity: number;
    subtotal: number;
  }>;
}

const ORDER_TYPE_TH: Record<string, string> = {
  dine_in: 'ทานที่ร้าน',
  takeaway: 'รับกลับบ้าน',
};

const PAYMENT_METHOD_TH: Record<string, string> = {
  promptpay: 'QR PromptPay',
  cash: 'เงินสดหน้าร้าน',
};

const STATUS_TH: Record<string, string> = {
  pending: 'รอรับออเดอร์',
  cooking: 'กำลังปรุงสดใหม่',
  ready: 'พร้อมเสิร์ฟ / รับอาหาร',
  completed: 'เสร็จสิ้น',
  cancelled: 'ยกเลิก',
};

export function formatLineOrderMessage(
  order: OrderNotificationPayload,
  eventType: 'order_created' | 'order_completed'
): string {
  const header =
    eventType === 'order_completed'
      ? `✅ ออเดอร์เสร็จสมบูรณ์แล้ว! [${order.orderCode}]`
      : `🍜 มีออเดอร์ใหม่เข้ามา! [${order.orderCode}]`;

  const locationLine =
    order.orderType === 'dine_in'
      ? `📍 รูปแบบ: ${ORDER_TYPE_TH[order.orderType] || order.orderType} (โต๊ะ ${order.tableNumber || '-'})`
      : `📍 รูปแบบ: ${ORDER_TYPE_TH[order.orderType] || 'รับกลับบ้าน'}`;

  const itemsText = order.items
    .map((item, idx) => {
      const noteText = item.notes ? ` · หมายเหตุ: ${item.notes}` : '';
      return `${idx + 1}. ${item.menuName} (${item.noodleType} / ${item.spiceLevel}${noteText}) x${item.quantity} = ฿${item.subtotal}`;
    })
    .join('\n');

  return [
    header,
    `ร้านก๋วยเตี๋ยวไผ่ทอง (นายไผ่ทอง ราษีทอง)`,
    `━━━━━━━━━━━━━━━━━━`,
    `👤 ลูกค้า: ${order.customerName} (${order.customerPhone})`,
    locationLine,
    `💳 ชำระเงิน: ${PAYMENT_METHOD_TH[order.paymentMethod] || order.paymentMethod} (${order.paymentStatus === 'paid' ? 'ชำระแล้ว' : 'รอตรวจสอบ/ชำระหน้าร้าน'})`,
    `📌 สถานะ: ${STATUS_TH[order.status] || order.status}`,
    `━━━━━━━━━━━━━━━━━━`,
    itemsText,
    `━━━━━━━━━━━━━━━━━━`,
    `💰 ยอดรวมทั้งหมด: ฿${order.totalAmount} บาท`,
  ].join('\n');
}

async function resolveLineCredentials(): Promise<{
  token: string;
  targetId: string;
  notifyOnCreate: boolean;
  notifyOnComplete: boolean;
}> {
  const settingsRows = await db.select().from(shopSettings).limit(1);
  const settings = settingsRows[0];

  const envToken = process.env.LINE_CHANNEL_ACCESS_TOKEN?.trim() || '';
  const envTarget = process.env.LINE_TARGET_ID?.trim() || '';

  return {
    token: envToken || settings?.lineChannelAccessToken || '',
    targetId: envTarget || settings?.lineTargetId || '',
    notifyOnCreate: settings ? settings.lineNotifyOnCreate : true,
    notifyOnComplete: settings ? settings.lineNotifyOnComplete : true,
  };
}

export async function dispatchLinePush(
  to: string,
  token: string,
  text: string
): Promise<{ ok: boolean; error?: string }> {
  try {
    const response = await fetch('https://api.line.me/v2/bot/message/push', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        to,
        messages: [{ type: 'text', text }],
      }),
    });

    if (!response.ok) {
      const errBody = await response.text().catch(() => '');
      return {
        ok: false,
        error: `LINE API ${response.status}: ${errBody.slice(0, 200)}`,
      };
    }
    return { ok: true };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Network error';
    return { ok: false, error: message };
  }
}

export async function sendLineOrderNotification(
  order: OrderNotificationPayload,
  eventType: 'order_created' | 'order_completed',
  force = false
): Promise<{ status: 'sent' | 'skipped_unconfigured' | 'failed'; error?: string }> {
  const creds = await resolveLineCredentials();
  if (!force) {
    if (eventType === 'order_created' && !creds.notifyOnCreate) {
      return { status: 'skipped_unconfigured' };
    }
    if (eventType === 'order_completed' && !creds.notifyOnComplete) {
      return { status: 'skipped_unconfigured' };
    }
  }

  const message = formatLineOrderMessage(order, eventType);

  if (!creds.token || !creds.targetId) {
    await db.insert(lineLogs).values({
      orderId: order.orderId,
      orderCode: order.orderCode,
      eventType,
      message,
      status: 'skipped_unconfigured',
      errorDetail: 'ยังไม่ได้ตั้งค่า LINE Channel Access Token หรือ Target ID',
    });
    return { status: 'skipped_unconfigured' };
  }

  const result = await dispatchLinePush(creds.targetId, creds.token, message);
  const status = result.ok ? 'sent' : 'failed';

  await db.insert(lineLogs).values({
    orderId: order.orderId,
    orderCode: order.orderCode,
    eventType,
    message,
    status,
    errorDetail: result.error || null,
  });

  if (result.ok) {
    await db
      .update(orders)
      .set({ lineNotified: true, lineNotifiedAt: new Date() })
      .where(eq(orders.id, order.orderId));
  }

  return { status, error: result.error };
}
