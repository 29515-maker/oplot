import QRCode from 'qrcode';

function crc16Ccitt(data: string): string {
  let crc = 0xffff;
  for (let i = 0; i < data.length; i++) {
    crc ^= data.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ 0x1021) & 0xffff;
      } else {
        crc = (crc << 1) & 0xffff;
      }
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

function tlv(tag: string, value: string): string {
  const len = value.length.toString().padStart(2, '0');
  return `${tag}${len}${value}`;
}

export function buildPromptPayPayload(rawTarget: string, amount?: number): string {
  const digits = rawTarget.replace(/[^0-9]/g, '');
  let targetTag = '01';
  let formattedTarget = digits;

  if (digits.length === 10 && digits.startsWith('0')) {
    // Thai mobile number -> 0066 + 9 digits
    targetTag = '01';
    formattedTarget = `0066${digits.slice(1)}`;
  } else if (digits.length === 13) {
    // National ID / Tax ID
    targetTag = '02';
    formattedTarget = digits;
  } else if (digits.length >= 15) {
    // e-Wallet ID
    targetTag = '03';
    formattedTarget = digits;
  } else {
    formattedTarget = `0066${digits.replace(/^0+/, '')}`;
  }

  const merchantAccount =
    tlv('00', 'A000000677010111') + tlv(targetTag, formattedTarget);

  const amountStr =
    typeof amount === 'number' && amount > 0 ? amount.toFixed(2) : '';

  const payloadWithoutCrc =
    tlv('00', '01') +
    tlv('01', amountStr ? '12' : '11') +
    tlv('29', merchantAccount) +
    tlv('53', '764') +
    (amountStr ? tlv('54', amountStr) : '') +
    tlv('58', 'TH') +
    '6304';

  const crc = crc16Ccitt(payloadWithoutCrc);
  return payloadWithoutCrc + crc;
}

export async function generatePromptPayQrDataUrl(
  promptpayId: string,
  amount: number
): Promise<{ payload: string; qrDataUrl: string }> {
  const payload = buildPromptPayPayload(promptpayId, amount);
  const qrDataUrl = await QRCode.toDataURL(payload, {
    width: 320,
    margin: 2,
    color: {
      dark: '#141210',
      light: '#FFFFFF',
    },
  });
  return { payload, qrDataUrl };
}
