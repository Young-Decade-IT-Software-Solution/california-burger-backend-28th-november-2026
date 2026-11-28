const { Product, Category, Brand, ProductOption } = require('../models');
const { successResponse, errorResponse } = require('../utils/response');

class MenuController {
  static async getMenu(req, res) {
    try {
      const { brandId, categoryId, search } = req.query;
      const query = { isAvailable: true };

      if (brandId) query.brand = brandId;
      if (categoryId) query.category = categoryId;
      if (search) {
        query.$or = [
          { nameEn: { $regex: search, $options: 'i' } },
          { nameAr: { $regex: search, $options: 'i' } },
          { descriptionEn: { $regex: search, $options: 'i' } }
        ];
      }

      const [brands, categories, products] = await Promise.all([
        Brand.find({ isActive: true }),
        Category.find({ isActive: true }).sort({ sortOrder: 1 }),
        Product.find(query).populate('options').populate('category').sort({ sortOrder: 1 })
      ]);

      return successResponse(res, {
        brands,
        categories,
        products
      });
    } catch (error) {
      return errorResponse(res, error.message, 500);
    }
  }

  static async getProductDetails(req, res) {
    try {
      const { id } = req.params;
      const product = await Product.findById(id).populate('options').populate('category').populate('brand');
      if (!product) {
        return errorResponse(res, 'Product not found', 404);
      }
      return successResponse(res, { product });
    } catch (error) {
      return errorResponse(res, error.message, 500);
    }
  }

  static async getCategories(req, res) {
    try {
      const categories = await Category.find({ isActive: true }).sort({ sortOrder: 1 });
      return successResponse(res, { categories });
    } catch (error) {
      return errorResponse(res, error.message, 500);
    }
  }

  static async getBrands(req, res) {
    try {
      const brands = await Brand.find({ isActive: true });
      return successResponse(res, { brands });
    } catch (error) {
      return errorResponse(res, error.message, 500);
    }
  }
}

module.exports = MenuController;
