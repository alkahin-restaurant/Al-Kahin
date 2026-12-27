import logo from './assets/logo.png'
// لو الفيديو ما موجود الموقع بيتبني عادي
const heroVideo = Object.values(import.meta.glob('./assets/hero.mp4', { eager: true, import: 'default' }))[0] || null
// كل ما يخص المطعم هنا. غيّره لمطعم آخر بدون لمس باقي الكود.
export const settings = {
  name: 'الكاهن',
  tagline: 'الطعم اللي بيعرف مزاجك',
  heroTitle: 'كل الحكاية أكل',
  heroVideo, // فيديو خلف العنوان (mp4). غيّره بفيديو الكاهن أو ضع null لخلفية متحركة
  heroPoster: null, // صورة تظهر قبل تحميل الفيديو
  heroSub: 'كيف تحب نخدمك؟ اختار طريقة الطلب.',
  logo, // الصورة داخل شعار الكاهن (دائرة). استبدلها بشعار/صورة الكاهن
  currency: 'ج.س',
  goatcounter: '', // اسم حسابك في goatcounter.com لعدّ الزوار (بدون كوكيز). فاضي = بدون عدّاد
  deliveryFee: 5000, // احتياطي فقط
  eta: { prepMin: 20, perKmMin: 3, spreadMin: 15 }, // الوقت التقريبي بالدقائق: تحضير + لكل كيلو
  restaurant: { lat: 15.750028, lng: 32.58625 }, // مكان المطعم الحقيقي
  delivery: {
    method: 'distance', // 'distance' بالمسافة أو 'zones' بالمناطق
    base: 0, perKm: 5000, maxKm: 10, // رسوم أساسية + سعر الكيلومتر + أقصى مسافة نوصّل ليها
    zones: [ // تُستعمل لو method هي 'zones'. كل منطقة دائرة (مركز ونصف قطر بالكيلومتر)
      { name: 'بحري', fee: 1500, lat: 15.64, lng: 32.53, radiusKm: 6 },
      { name: 'أم درمان', fee: 3000, lat: 15.64, lng: 32.48, radiusKm: 8 },
    ],
  },
  bankak: { account: '8000620', name: 'محمد أحمد الإمام' }, // رقم حساب بنكك واسم صاحبه. لو الرقم فاضي خيار بنكك ما بيظهر
  whatsapp: '249115928313', // رقم واتساب المطعم بالصيغة الدولية بدون + (249 للسودان)
  // بعد كم دقيقة تذكرة الكاشير تبقى حمرا: طلب ما اتأكد، في المطبخ، في الطريق
  lateAfter: { new: 10, kitchen: 35, road: 60 },
  openHour: 8, closeHour: 23, // ساعات الفتح (8 صباحا إلى 11 مساء)
  forceClosed: false, // اجعلها true لقفل الطلب يدويا
  demo: false, // يظهر زر محاكاة تقدّم حالة الطلب للعرض فقط. اجعلها false قبل النشر
  phone: '0115928313',
  address: 'بحري، الكدرو، جنوب آخر محطة',
  hours: 'يوميا من 8 صباحا إلى 11 مساء',
  featured: [1, 2, 3, 4, 5, 6], // أرقام الأصناف التي تظهر في الصفحة الرئيسية
  // آراء تجريبية: استبدلها بآراء زبائن حقيقيين قبل النشر
  reviews: [
  ],
  colors: { card: '#fffdf8', hot: '#d7141a', gold: '#e9b949', brand: '#c41218', dark: '#211b17', soft: '#eee5d8', pink: '#f1e3d9', mint: '#e9e3d6', bg: '#f7f3eb' },
}
