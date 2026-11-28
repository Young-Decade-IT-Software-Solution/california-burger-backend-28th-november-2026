require('dotenv').config();
const mongoose = require('mongoose');
const {
  AdminUser, Brand, Category, Product, ProductOption, Branch,
  Merchandise, Game, Reward, Voucher, AppSettings, User
} = require('../models');

async function seedData() {
  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/california_burger';
  console.log(`[Seed] Connecting to ${uri}...`);

  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
    console.log('[Seed] Database connected.');

    // Clear existing collections
    console.log('[Seed] Clearing previous data...');
    await Promise.all([
      AdminUser.deleteMany({}),
      Brand.deleteMany({}),
      Category.deleteMany({}),
      Product.deleteMany({}),
      ProductOption.deleteMany({}),
      Branch.deleteMany({}),
      Merchandise.deleteMany({}),
      Game.deleteMany({}),
      Reward.deleteMany({}),
      Voucher.deleteMany({}),
      AppSettings.deleteMany({})
    ]);

    // 1. App Settings
    console.log('[Seed] Creating App Settings...');
    await AppSettings.create({
      companyNameEn: 'The California Burger LLC',
      companyNameAr: 'شركة ذا كاليفورنيا برجر ذ.م.م',
      vatNumber: '300000000000003',
      standardVatRate: 0.15,
      defaultCurrency: 'SAR',
      standardDeliveryFee: 15,
      pointsPerSarSpent: 1,
      sarValuePerPoint: 0.05,
      isWaitlistActiveGlobally: true,
      isDeliveryActiveGlobally: true,
      supportPhone: '+966920000123',
      supportEmail: 'care@californiaburger.sa'
    });

    // 2. Admin Users
    console.log('[Seed] Creating Admin Users...');
    await AdminUser.create([
      {
        name: 'Super Administrator',
        email: 'admin@californiaburger.sa',
        password: 'Admin@123456',
        role: 'super_admin'
      },
      {
        name: 'Riyadh Branch Manager',
        email: 'riyadh.manager@californiaburger.sa',
        password: 'Manager@123456',
        role: 'branch_manager'
      }
    ]);

    // 3. Brand
    console.log('[Seed] Creating Brand...');
    const brand = await Brand.create({
      nameEn: 'The California Burger',
      nameAr: 'ذا كاليفورنيا برجر',
      slug: 'the-california-burger',
      descriptionEn: 'Authentic California-style smashed burgers, house sauces and hand-spun shakes in Saudi Arabia.',
      descriptionAr: 'برجر كاليفورنيا الكلاسيكي المحضر باللحم البقري الطازج والصلصات الخاصة وميلك شيك مميز في المملكة العربية السعودية.',
      logoUrl: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=400&q=80',
      bannerUrl: 'https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=1200&q=80'
    });

    // 4. Branches (Saudi Arabia)
    console.log('[Seed] Creating Saudi Branches...');
    const branches = await Branch.create([
      {
        nameEn: 'Al Olaya Branch - Riyadh',
        nameAr: 'فرع العليا - الرياض',
        brand: brand._id,
        city: 'Riyadh',
        districtEn: 'Al Olaya',
        districtAr: 'العليا',
        addressEn: 'Prince Muhammad Ibn Abd Al Aziz St (Tahliya), Riyadh',
        addressAr: 'شارع الأمير محمد بن عبدالعزيز (التحلية)، العليا، الرياض',
        coordinates: { latitude: 24.700346, longitude: 46.685329 },
        phone: '+966 11 419 8822',
        operatingHoursEn: '12:00 PM - 02:00 AM Daily',
        operatingHoursAr: '١٢:٠٠ ظهراً - ٠٢:٠٠ صباحاً يومياً',
        googleMapsUrl: 'https://maps.google.com/?q=24.700346,46.685329',
        googleReviewUrl: 'https://g.page/r/california-burger-olaya/review',
        averageRating: 4.8,
        reviewCount: 2340,
        isWaitlistEnabled: true,
        isDeliveryEnabled: true
      },
      {
        nameEn: 'Hittin Boulevard Branch - Riyadh',
        nameAr: 'فرع حطين بوليفارد - الرياض',
        brand: brand._id,
        city: 'Riyadh',
        districtEn: 'Hittin',
        districtAr: 'حطين',
        addressEn: 'Prince Turki Ibn Abdulaziz Al Awwal Rd, Hittin, Riyadh',
        addressAr: 'طريق الأمير تركي بن عبدالعزيز الأول، حطين، الرياض',
        coordinates: { latitude: 24.773822, longitude: 46.602319 },
        phone: '+966 11 419 8833',
        operatingHoursEn: '01:00 PM - 03:00 AM Daily',
        operatingHoursAr: '٠١:٠٠ ظهراً - ٠٣:٠٠ صباحاً يومياً',
        googleMapsUrl: 'https://maps.google.com/?q=24.773822,46.602319',
        googleReviewUrl: 'https://g.page/r/california-burger-hittin/review',
        averageRating: 4.9,
        reviewCount: 3820,
        isWaitlistEnabled: true,
        isDeliveryEnabled: true
      },
      {
        nameEn: 'Al Rawdah Branch - Jeddah',
        nameAr: 'فرع الروضة - جدة',
        brand: brand._id,
        city: 'Jeddah',
        districtEn: 'Al Rawdah',
        districtAr: 'الروضة',
        addressEn: 'Prince Saud Al Faisal St, Al Rawdah, Jeddah',
        addressAr: 'شارع الأمير سعود الفيصل، الروضة، جدة',
        coordinates: { latitude: 21.564411, longitude: 39.150244 },
        phone: '+966 12 665 9911',
        operatingHoursEn: '01:00 PM - 02:30 AM Daily',
        operatingHoursAr: '٠١:٠٠ ظهراً - ٠٢:٣٠ صباحاً يومياً',
        googleMapsUrl: 'https://maps.google.com/?q=21.564411,39.150244',
        googleReviewUrl: 'https://g.page/r/california-burger-rawdah/review',
        averageRating: 4.7,
        reviewCount: 1910,
        isWaitlistEnabled: true,
        isDeliveryEnabled: true
      },
      {
        nameEn: 'Corniche Branch - Al Khobar',
        nameAr: 'فرع الكورنيش - الخبر',
        brand: brand._id,
        city: 'Al Khobar',
        districtEn: 'Corniche',
        districtAr: 'الكورنيش',
        addressEn: 'Prince Turki Street, Corniche, Al Khobar',
        addressAr: 'طريق الأمير تركي، الكورنيش، الخبر',
        coordinates: { latitude: 26.302311, longitude: 50.218412 },
        phone: '+966 13 898 4400',
        operatingHoursEn: '12:00 PM - 01:30 AM Daily',
        operatingHoursAr: '١٢:٠٠ ظهراً - ٠١:٣٠ صباحاً يومياً',
        googleMapsUrl: 'https://maps.google.com/?q=26.302311,50.218412',
        googleReviewUrl: 'https://g.page/r/california-burger-khobar/review',
        averageRating: 4.8,
        reviewCount: 1420,
        isWaitlistEnabled: true,
        isDeliveryEnabled: true
      }
    ]);

    // 5. Product Options (Add-ons)
    console.log('[Seed] Creating Product Options...');
    const pattyOption = await ProductOption.create({
      nameEn: 'Patty Options',
      nameAr: 'خيارات الشريحة',
      type: 'single',
      isRequired: true,
      minSelect: 1,
      maxSelect: 1,
      items: [
        { nameEn: 'Double Patty', nameAr: 'شريحتان لحم', priceExtra: 0, isDefault: true },
        { nameEn: 'Triple Patty (+12 SAR)', nameAr: 'ثلاث شرائح لحم (+١٢ ر.س)', priceExtra: 12 },
        { nameEn: 'Quad Patty (+22 SAR)', nameAr: 'أربع شرائح لحم (+٢٢ ر.س)', priceExtra: 22 }
      ]
    });

    const addOnOption = await ProductOption.create({
      nameEn: 'Add-Ons & Extras',
      nameAr: 'إضافات ومكملات',
      type: 'multiple',
      isRequired: false,
      minSelect: 0,
      maxSelect: 4,
      items: [
        { nameEn: 'Extra California Special Sauce', nameAr: 'صوص كاليفورنيا الخاص إضافي', priceExtra: 4 },
        { nameEn: 'Smoked Halal Beef Bacon', nameAr: 'بيكون بقري حلال مدخن', priceExtra: 7 },
        { nameEn: 'Spicy Pickled Jalapeños', nameAr: 'هلابينو مخلل حار', priceExtra: 3 },
        { nameEn: 'Melted American Cheese Slice', nameAr: 'شريحة جبن أمريكي ذائب', priceExtra: 4 }
      ]
    });

    // 6. Categories
    console.log('[Seed] Creating Categories...');
    const categories = await Category.create([
      {
        nameEn: 'Smashed Burgers',
        nameAr: 'سماش برجر',
        slug: 'smashed-burgers',
        brand: brand._id,
        imageUrl: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=400&q=80',
        sortOrder: 1
      },
      {
        nameEn: 'Chicken Specials',
        nameAr: 'سبيشال الدجاج',
        slug: 'chicken-specials',
        brand: brand._id,
        imageUrl: 'https://images.unsplash.com/photo-1625813506062-0aeb1d7a094b?auto=format&fit=crop&w=400&q=80',
        sortOrder: 2
      },
      {
        nameEn: 'Sides & Loaded Fries',
        nameAr: 'المقبلات والبطاطس المحملة',
        slug: 'sides-fries',
        brand: brand._id,
        imageUrl: 'https://images.unsplash.com/photo-1576107232684-1279f3908594?auto=format&fit=crop&w=400&q=80',
        sortOrder: 3
      },
      {
        nameEn: 'Hand-Spun Shakes',
        nameAr: 'ميلك شيك يدوي',
        slug: 'shakes',
        brand: brand._id,
        imageUrl: 'https://images.unsplash.com/photo-1572490122747-3968b75cc699?auto=format&fit=crop&w=400&q=80',
        sortOrder: 4
      },
      {
        nameEn: 'Signature Combos',
        nameAr: 'وجبات الكومبو',
        slug: 'combos',
        brand: brand._id,
        imageUrl: 'https://images.unsplash.com/photo-1594212699903-ec8a3eca50f5?auto=format&fit=crop&w=400&q=80',
        sortOrder: 5
      }
    ]);

    // 7. Products
    console.log('[Seed] Creating Products...');
    await Product.create([
      {
        nameEn: 'The Cali Classic Double Smashed',
        nameAr: 'ذا كالي كلاسيك دبل سماش',
        descriptionEn: 'Two freshly smashed Angus beef patties, double melted American cheese, caramelized onions, crisp lettuce, pickles, and our signature California sauce on a toasted brioche bun.',
        descriptionAr: 'شريحتان من لحم الأنجوس الطازج المضغوط على الصاج الساخن مع جبنة أمريكية ذائبة وبصل مكرمل وخس مقرمش ومخلل وصلصة كاليفورنيا الخاصة داخل خبز البريوش المحمص.',
        price: 38,
        calories: 780,
        brand: brand._id,
        category: categories[0]._id,
        imageUrl: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=600&q=80',
        isBestSeller: true,
        isFeatured: true,
        options: [pattyOption._id, addOnOption._id],
        sortOrder: 1
      },
      {
        nameEn: 'Cali Triple Truffle Smashed',
        nameAr: 'كالي تريبل ترفل سماش',
        descriptionEn: 'Three smashed Angus patties, sautéed garlic mushrooms, Swiss cheese, crispy fried onion strings, and luxurious black truffle aioli.',
        descriptionAr: 'ثلاث شرائح أنجوس مع فطر سوتيه بالثوم، جبنة سويسرية، بصل مقلي مقرمش ومايونيز الكمأة السوداء الفاخرة.',
        price: 49,
        calories: 950,
        brand: brand._id,
        category: categories[0]._id,
        imageUrl: 'https://images.unsplash.com/photo-1586190848861-99aa4a171e90?auto=format&fit=crop&w=600&q=80',
        isBestSeller: true,
        isFeatured: true,
        options: [addOnOption._id],
        sortOrder: 2
      },
      {
        nameEn: 'West Coast Crispy Chicken',
        nameAr: 'وست كوست كريسبي تشيكن',
        descriptionEn: 'Golden buttermilk fried chicken breast, California slaw, sweet pickles, spicy mayo, and melted Monterey Jack cheese.',
        descriptionAr: 'صدر دجاج مقلي ومقرمش متبل باللبن، سلطة كولسلو كاليفورنيا، مخلل حلو، مايونيز حار وجبنة مونتيري جاك.',
        price: 36,
        calories: 710,
        brand: brand._id,
        category: categories[1]._id,
        imageUrl: 'https://images.unsplash.com/photo-1625813506062-0aeb1d7a094b?auto=format&fit=crop&w=600&q=80',
        isBestSeller: false,
        isFeatured: true,
        options: [addOnOption._id],
        sortOrder: 3
      },
      {
        nameEn: 'California Animal-Style Loaded Fries',
        nameAr: 'بطاطس كاليفورنيا أنيمال ستايل',
        descriptionEn: 'Golden crispy skin-on fries piled high with grilled caramelized onions, chopped halal beef bacon, melted double cheddar, and smothered in California sauce.',
        descriptionAr: 'بطاطس ذهبية مقرمشة يعلوها بصل مكرمل مشوي، قطع بيكون بقري حلال، جبنة شيدر مضاعفة ذائبة وتغطى بصوص كاليفورنيا السري.',
        price: 26,
        calories: 620,
        brand: brand._id,
        category: categories[2]._id,
        imageUrl: 'https://images.unsplash.com/photo-1576107232684-1279f3908594?auto=format&fit=crop&w=600&q=80',
        isBestSeller: true,
        isFeatured: true,
        sortOrder: 4
      },
      {
        nameEn: 'Hand-Spun Strawberry Shortcake Shake',
        nameAr: 'ميلك شيك الفراولة والكعك القصير',
        descriptionEn: 'Crafted with premium rich vanilla bean ice cream, real crushed strawberries, graham biscuit crumble, and topped with fresh whipped cream.',
        descriptionAr: 'محضر من آيس كريم الفانيليا الفاخر مع فراولة طازجة مهروسة وبسكويت غراهام ومغطى بكريمة مخفوقة طازجة.',
        price: 24,
        calories: 540,
        brand: brand._id,
        category: categories[3]._id,
        imageUrl: 'https://images.unsplash.com/photo-1572490122747-3968b75cc699?auto=format&fit=crop&w=600&q=80',
        isBestSeller: true,
        isFeatured: true,
        sortOrder: 5
      },
      {
        nameEn: 'The Cali Feast Combo',
        nameAr: 'كومبو وليمة كاليفورنيا',
        descriptionEn: 'The Cali Classic Double Smashed Burger + California Animal-Style Loaded Fries + Any Hand-Spun Shake of your choice.',
        descriptionAr: 'برجر كالي كلاسيك دبل سماش + بطاطس أنيمال ستايل المحملة + أي ميلك شيك يدوي من اختيارك.',
        price: 64,
        calories: 1450,
        brand: brand._id,
        category: categories[4]._id,
        imageUrl: 'https://images.unsplash.com/photo-1594212699903-ec8a3eca50f5?auto=format&fit=crop&w=600&q=80',
        isBestSeller: true,
        isFeatured: true,
        sortOrder: 6
      }
    ]);

    // 8. Merchandise Catalogue
    console.log('[Seed] Creating Merchandise Store...');
    await Merchandise.create([
      {
        nameEn: 'California Burger Vintage Heavyweight Hoodie',
        nameAr: 'هودي كاليفورنيا برجر كلاسيكي ثقيل',
        descriptionEn: '100% French Terry cotton, heavyweight 450 GSM vintage black hoodie with embroidered heritage California Burger chest insignia and back palm illustration.',
        descriptionAr: 'قطن فرنسي ١٠٠٪ فاخر وثقيل ٤٥٠ غرام باللون الأسود الكلاسيكي مع تطريز شعار كاليفورنيا برجر على الصدر ورسمة النخيل في الخلف.',
        price: 189,
        category: 'apparel',
        imageUrl: 'https://images.unsplash.com/photo-1556905055-8f358a7a47b2?auto=format&fit=crop&w=600&q=80',
        isFeatured: true,
        variations: [
          { size: 'S', colorEn: 'Vintage Black', colorAr: 'أسود كلاسيكي', stock: 25 },
          { size: 'M', colorEn: 'Vintage Black', colorAr: 'أسود كلاسيكي', stock: 40 },
          { size: 'L', colorEn: 'Vintage Black', colorAr: 'أسود كلاسيكي', stock: 35 },
          { size: 'XL', colorEn: 'Vintage Black', colorAr: 'أسود كلاسيكي', stock: 20 }
        ]
      },
      {
        nameEn: 'Cali Embroidered Corduroy Snapback Cap',
        nameAr: 'قبعة كوردروي مطرزة كاليفورنيا كاب',
        descriptionEn: 'Classic unstructured 6-panel corduroy snapback cap in California crimson red with custom brass buckle.',
        descriptionAr: 'قبعة كوردروي كلاسيكية من ٦ ألواح باللون الأحمر الكاليفورني مع تطريز راقي ومشبك نحاسي أنيق.',
        price: 99,
        category: 'headwear',
        imageUrl: 'https://images.unsplash.com/photo-1588850561407-ed78c282e89b?auto=format&fit=crop&w=600&q=80',
        isFeatured: true,
        variations: [
          { size: 'Standard', colorEn: 'Crimson Red', colorAr: 'أحمر قرمزي', stock: 60 }
        ]
      },
      {
        nameEn: 'The California Burger Retro Boxy Tee',
        nameAr: 'تي شيرت بوكسي ريترو كاليفورنيا برجر',
        descriptionEn: 'Heavyweight 240 GSM organic cotton t-shirt with ribbed collar and silk-screened California palm burger emblem.',
        descriptionAr: 'تي شيرت قطني عضوي ثقيل ٢٤٠ غرام بقصة بوكسي عصرية وطبعة سيلك سكرين تدوم طويلاً.',
        price: 119,
        category: 'apparel',
        imageUrl: 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=600&q=80',
        isFeatured: true,
        variations: [
          { size: 'S', colorEn: 'Off-White', colorAr: 'أبيض عاجي', stock: 30 },
          { size: 'M', colorEn: 'Off-White', colorAr: 'أبيض عاجي', stock: 50 },
          { size: 'L', colorEn: 'Off-White', colorAr: 'أبيض عاجي', stock: 45 },
          { size: 'XL', colorEn: 'Off-White', colorAr: 'أبيض عاجي', stock: 25 }
        ]
      },
      {
        nameEn: 'Insulated Matte Black Steel Tumbler 500ml',
        nameAr: 'كوب ستيل حراري أسود مطفي ٥٠٠ مل',
        descriptionEn: 'Double-walled vacuum insulated bottle keeps milkshakes frosty for 18 hours or coffee hot for 8 hours. Laser-etched logo.',
        descriptionAr: 'كوب حافظ للحرارة والبرودة بجدار مزدوج يحفظ الميلك شيك بارداً لمدة ١٨ ساعة مع شعار محفور بالليزر.',
        price: 79,
        category: 'drinkware',
        imageUrl: 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&w=600&q=80',
        isFeatured: true,
        variations: [
          { size: 'Standard', colorEn: 'Matte Black', colorAr: 'أسود مطفي', stock: 80 }
        ]
      }
    ]);

    // 9. Interactive Waiting Games
    console.log('[Seed] Creating Interactive Waiting Games...');
    await Game.create([
      {
        gameId: 'burger_stack',
        titleEn: 'Burger Stack Challenge',
        titleAr: 'تحدي رص البرجر',
        descriptionEn: 'Catch and stack the falling buns, Angus patties, cheese slices and tomatoes on the tray! Score 50+ to win 20 loyalty points and unlock exclusive discounts.',
        descriptionAr: 'التقط ورص قطع الخبز، وشرائح اللحم، والجبنة والطماطم بدقة على الصينية! حقق ٥٠ نقطة أو أكثر لتربح ٢٠ نقطة ولاء وقسائم خصم.',
        iconUrl: '🍔',
        minScoreForReward: 50,
        rewardPoints: 20,
        rewardVoucherPercent: 15,
        maxPlaysPerDayPerUser: 5
      },
      {
        gameId: 'burger_catch',
        titleEn: 'Catch The Burger',
        titleAr: 'التقط مكونات البرجر',
        descriptionEn: 'Move the basket left and right to catch delicious fresh ingredients while dodging burnt charcoal! Earn loyalty points while you wait.',
        descriptionAr: 'حرك السلة يميناً ويساراً لجمع المكونات الطازجة وتجنب الفحم المحترق! اكسب نقاط ولاء أثناء انتظار طاولتك أو طلبك.',
        iconUrl: '🎮',
        minScoreForReward: 50,
        rewardPoints: 20,
        rewardVoucherPercent: 10,
        maxPlaysPerDayPerUser: 5
      }
    ]);

    // 10. Loyalty Rewards Catalogue
    console.log('[Seed] Creating Loyalty Rewards...');
    await Reward.create([
      {
        titleEn: 'Free Animal-Style Loaded Fries',
        titleAr: 'بطاطس أنيمال ستايل مجانية',
        descriptionEn: 'Redeem 250 points for a full portion of California Animal-Style Loaded Fries.',
        descriptionAr: 'استبدل ٢٥٠ نقطة بوجبة بطاطس أنيمال ستايل المحملة مجاناً.',
        pointsRequired: 250,
        rewardType: 'free_item',
        imageUrl: 'https://images.unsplash.com/photo-1576107232684-1279f3908594?auto=format&fit=crop&w=400&q=80'
      },
      {
        titleEn: '20 SAR Voucher Discount',
        titleAr: 'قسيمة خصم ٢٠ ريال سعودي',
        descriptionEn: 'Redeem 400 points to receive a flat 20 SAR discount on your delivery or dine-in order.',
        descriptionAr: 'استبدل ٤٠٠ نقطة بخصم نقدي مباشر بقيمة ٢٠ ريال سعودي على طلبك.',
        pointsRequired: 400,
        rewardType: 'discount_voucher',
        discountFixedAmount: 20,
        imageUrl: 'https://images.unsplash.com/photo-1559526324-4b87b5e36e44?auto=format&fit=crop&w=400&q=80'
      },
      {
        titleEn: 'Free Hand-Spun Strawberry Shake',
        titleAr: 'ميلك شيك الفراولة اليدوي مجاناً',
        descriptionEn: 'Redeem 300 points for any signature hand-spun milkshake.',
        descriptionAr: 'استبدل ٣٠٠ نقطة بميلك شيك الفراولة اليدوي الطازج مجاناً.',
        pointsRequired: 300,
        rewardType: 'free_item',
        imageUrl: 'https://images.unsplash.com/photo-1572490122747-3968b75cc699?auto=format&fit=crop&w=400&q=80'
      }
    ]);

    // 11. Vouchers
    console.log('[Seed] Creating Welcome Vouchers...');
    await Voucher.create([
      {
        code: 'CALI15',
        titleEn: '15% Off Your First Order',
        titleAr: 'خصم ١٥٪ على طلبك الأول',
        discountType: 'percentage',
        discountValue: 15,
        minimumOrderAmount: 40,
        maxDiscountAmount: 30,
        validUntil: new Date('2027-12-31')
      },
      {
        code: 'RIYADH20',
        titleEn: '20 SAR Off On Orders Above 80 SAR',
        titleAr: 'خصم ٢٠ ريال على الطلبات فوق ٨٠ ريال',
        discountType: 'fixed_amount',
        discountValue: 20,
        minimumOrderAmount: 80,
        validUntil: new Date('2027-12-31')
      }
    ]);

    // 12. Demo Customer
    console.log('[Seed] Creating Demo Customer...');
    await User.create({
      name: 'Fahad Al-Otaibi',
      phone: '+966501234567',
      email: 'fahad@example.sa',
      loyaltyPoints: 480,
      tier: 'silver',
      preferredLanguage: 'ar'
    });

    console.log('----------------------------------------------------');
    console.log('✅ SEED COMPLETED SUCCESSFULLY FOR THE CALIFORNIA BURGER');
    console.log('Super Admin Login: admin@californiaburger.sa / Admin@123456');
    console.log('Demo Customer: +966501234567 (OTP in Dev: 123456)');
    console.log('----------------------------------------------------');

    process.exit(0);
  } catch (error) {
    console.error('[Seed Error]:', error);
    process.exit(1);
  }
}

seedData();
