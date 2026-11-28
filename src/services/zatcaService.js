const { generateZatcaQrDataUrl } = require('../utils/zatca');
const { AppSettings } = require('../models');

class ZatcaService {
  static async createInvoiceData(order) {
    try {
      const settings = (await AppSettings.findOne()) || {
        companyNameEn: 'The California Burger LLC',
        companyNameAr: 'شركة ذا كاليفورنيا برجر ذ.م.م',
        vatNumber: '300000000000003',
        standardVatRate: 0.15
      };

      const sellerName = settings.companyNameAr || settings.companyNameEn || 'The California Burger';
      const vatNumber = settings.vatNumber || '300000000000003';
      const timestamp = order.createdAt ? order.createdAt.toISOString() : new Date().toISOString();
      const totalAmount = order.totalAmount;
      const vatAmount = order.vatAmount;

      const qrDataUrl = await generateZatcaQrDataUrl({
        sellerName,
        vatNumber,
        timestamp,
        totalAmount,
        vatAmount
      });

      return {
        qrDataUrl,
        sellerName,
        vatNumber,
        vatRatePercent: 15,
        timestamp
      };
    } catch (err) {
      console.error('[ZatcaService Error]:', err);
      return {
        qrDataUrl: '',
        sellerName: 'The California Burger',
        vatNumber: '300000000000003',
        vatRatePercent: 15,
        timestamp: new Date().toISOString()
      };
    }
  }
}

module.exports = ZatcaService;
