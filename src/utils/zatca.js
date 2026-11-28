/**
 * Saudi ZATCA (Fatoora) Phase 1 / Phase 2 E-Invoicing TLV QR Code Generator
 * In Saudi Arabia, simplified e-invoices require a QR code containing:
 * 1. Seller's Name (Tag 1)
 * 2. VAT Registration Number (Tag 2)
 * 3. Timestamp (Tag 3, ISO 8601)
 * 4. Invoice Total with VAT (Tag 4)
 * 5. VAT Total (Tag 5)
 */
const qrcode = require('qrcode');

function getTLV(tagNumber, tagValue) {
  const valueBuffer = Buffer.from(String(tagValue), 'utf-8');
  const tagBuffer = Buffer.from([tagNumber]);
  const lengthBuffer = Buffer.from([valueBuffer.length]);
  return Buffer.concat([tagBuffer, lengthBuffer, valueBuffer]);
}

function generateZatcaBase64TLV({ sellerName, vatNumber, timestamp, totalAmount, vatAmount }) {
  try {
    const tlv1 = getTLV(1, sellerName);
    const tlv2 = getTLV(2, vatNumber);
    const tlv3 = getTLV(3, typeof timestamp === 'string' ? timestamp : new Date(timestamp).toISOString());
    const tlv4 = getTLV(4, Number(totalAmount).toFixed(2));
    const tlv5 = getTLV(5, Number(vatAmount).toFixed(2));

    const totalBuffer = Buffer.concat([tlv1, tlv2, tlv3, tlv4, tlv5]);
    return totalBuffer.toString('base64');
  } catch (err) {
    console.error('Error generating ZATCA TLV:', err);
    return '';
  }
}

async function generateZatcaQrDataUrl(params) {
  try {
    const base64TLV = generateZatcaBase64TLV(params);
    if (!base64TLV) return '';
    return await qrcode.toDataURL(base64TLV);
  } catch (err) {
    console.error('Error generating ZATCA QR Data URL:', err);
    return '';
  }
}

module.exports = {
  generateZatcaBase64TLV,
  generateZatcaQrDataUrl
};
