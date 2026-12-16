import type { Language, OrderStatus } from '../types/shop';

const BANGLA_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

export function formatDigits(value: string | number, useBanglaDigits = false): string {
  const str = String(value);
  if (!useBanglaDigits) return str;
  return str.replace(/\d/g, (d) => BANGLA_DIGITS[Number(d)] ?? d);
}

export function formatMoney(amount: number, useBanglaDigits = false): string {
  const formatted = new Intl.NumberFormat('en-BD', { maximumFractionDigits: 0 }).format(
    Number(amount) || 0
  );
  return `৳${formatDigits(formatted, useBanglaDigits)}`;
}

export function translateAuthError(message: string, lang: Language): string {
  const lower = message.toLowerCase();
  if (lang === 'en') return message;
  if (lower.includes('invalid-email')) return 'সঠিক ইমেইল ঠিকানা দিন।';
  if (lower.includes('wrong-password') || lower.includes('invalid-credential'))
    return 'ইমেইল বা পাসওয়ার্ড সঠিক নয়।';
  if (lower.includes('user-not-found')) return 'এই ইমেইলে কোনো অ্যাকাউন্ট পাওয়া যায়নি।';
  if (lower.includes('email-already-in-use')) return 'এই ইমেইল দিয়ে আগেই অ্যাকাউন্ট খোলা হয়েছে।';
  if (lower.includes('weak-password')) return 'পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।';
  if (lower.includes('popup-closed-by-user')) return 'গুগল সাইন-ইন বাতিল করা হয়েছে।';
  if (lower.includes('network-request-failed')) return 'ইন্টারনেট সংযোগ নেই।';
  return 'লগইন সম্পন্ন করা যায়নি। আবার চেষ্টা করুন।';
}

export const STATUS_LABELS: Record<OrderStatus, { bn: string; en: string }> = {
  Pending: { bn: 'অপেক্ষমাণ', en: 'Pending' },
  Confirmed: { bn: 'নিশ্চিত', en: 'Confirmed' },
  Processing: { bn: 'প্রস্তুত হচ্ছে', en: 'Processing' },
  Shipped: { bn: 'পথে আছে', en: 'Shipped' },
  Delivered: { bn: 'ডেলিভারড', en: 'Delivered' },
  Completed: { bn: 'সম্পন্ন', en: 'Completed' },
  Cancelled: { bn: 'বাতিল', en: 'Cancelled' },
  Rejected: { bn: 'প্রত্যাখ্যাত', en: 'Rejected' },
};

export const STRINGS = {
  bn: {
    appName: 'আউরা শপ',
    tagline: 'ঘরের কাছের প্যান্ট্রি — প্রতিটি ঘরে নিরাপদ ও নির্ভরযোগ্য খাদ্য।',
    offlineBanner: 'ইন্টারনেট সংযোগ নেই — অফলাইন কার্ট সংরক্ষিত আছে',
    searchPlaceholder: 'পণ্য খুঁজুন (মধু, সরিষার তেল, ঘি...)',
    featuredCategories: 'জনপ্রিয় ক্যাটাগরি',
    resetFilter: 'সব দেখুন',
    allProducts: 'সকল পণ্য',
    categoryProducts: 'ক্যাটাগরির পণ্য',
    itemsCount: 'টি পণ্য',
    noProductsFound: 'এই ক্যাটাগরিতে কোনো পণ্য পাওয়া যায়নি।',
    comboDeals: 'স্পেশাল কম্বো অফার',
    saveLabel: 'ছাড়',
    addToCart: 'কার্টে যোগ করুন',
    addedToast: 'কার্টে যোগ হয়েছে',
    orderViaChat: 'চ্যাটে অর্ডার করুন',
    footerDesc: 'আউরা শপ একটি নিরাপদ ই-কমার্স প্ল্যাটফর্ম, যা প্রতিটি ঘরে খাঁটি ও নির্ভরযোগ্য খাদ্য পৌঁছে দেয়।',
    addressLabel: 'রামপুরা, ঢাকা, বাংলাদেশ',
    whatsappSupport: 'হোয়াটসঅ্যাপ: 01964544142',
    navHome: 'হোম',
    navMenu: 'মেনু',
    navCart: 'কার্ট',
    navAccount: 'অ্যাকাউন্ট',
    navProfile: 'প্রোফাইল',
    helloGuest: 'স্বাগতম!',
    tapSignIn: 'সাইন ইন বা রেজিস্টার করতে ট্যাপ করুন',
    openAdminPanel: 'অ্যাডমিন প্যানেল খুলুন',
    yourCart: 'আপনার কার্ট',
    cartEmpty: 'আপনার কার্ট খালি',
    subtotal: 'সর্বমোট',
    proceedCheckout: 'অর্ডার সম্পন্ন করুন',
    accountTitle: 'অ্যাকাউন্ট ও সাইন ইন',
    myAccount: 'আমার অ্যাকাউন্ট',
    guestPrompt: 'আপনার অর্ডার পরিচালনা এবং নিরাপদ তথ্য সংরক্ষণের জন্য সাইন ইন করুন।',
    loginCardTitle: 'লগইন বা নতুন অ্যাকাউন্ট তৈরি করুন',
    emailPlaceholder: 'ইমেইল ঠিকানা',
    passwordPlaceholder: 'পাসওয়ার্ড (কমপক্ষে ৬ অক্ষর)',
    signIn: 'সাইন ইন',
    createAccount: 'নতুন অ্যাকাউন্ট খুলুন',
    orContinue: 'অথবা',
    googleSignIn: 'Google দিয়ে সাইন ইন',
    signOut: 'সাইন আউট',
    savedCartItems: 'সংরক্ষিত কার্ট পণ্য',
    accountStatus: 'অ্যাকাউন্ট অবস্থা',
    activeStatus: 'সক্রিয়',
    completedOrders: 'সম্পন্ন অর্ডার',
    codUnlocked: 'ক্যাশ অন ডেলিভারি আনলক হয়েছে',
    codProgress: '২টি অর্ডার সম্পন্ন হলে ক্যাশ অন ডেলিভারি চালু হবে',
    orderHistory: 'আমার অর্ডারের তালিকা',
    noOrdersYet: 'এখনো কোনো অর্ডার নেই।',
    deleteAccount: 'অ্যাকাউন্ট মুছে ফেলুন',
    deleteAccountConfirm: 'আপনি কি নিশ্চিতভাবে অ্যাকাউন্ট মুছে ফেলতে চান? এটি পূর্বাবস্থায় ফেরানো যাবে না।',
    privacyPolicy: 'প্রাইভেসি পলিসি',
    playStoreKit: 'প্লে স্টোর ও AAB প্রস্তুতি',
    banglaDigitsToggle: 'বাংলা সংখ্যা (১২৩)',
    installApp: 'অ্যাপ ইনস্টল করুন',
    chatFab: 'সাহায্য / অর্ডার',
    chatTitle: 'Aura Shop সহায়ক',
    chatPlaceholder: 'এখানে লিখুন',
    sendBtn: 'পাঠান',
    quantity: 'পরিমাণ',
    reviewsTitle: 'ক্রেতাদের মতামত',
    adminTitle: 'অ্যাডমিন প্যানেল',
    backToStore: 'স্টোরে ফিরুন',
    tabBranding: 'ব্র্যান্ডিং ও ব্যানার',
    tabCategories: 'ক্যাটাগরি',
    tabProducts: 'পণ্য সমূহ',
    tabOrders: 'অর্ডার ও সেটিংস',
    tabPlayStore: 'প্লে স্টোর AAB',
  },
  en: {
    appName: 'Aura Shop',
    tagline: 'A pantry close to home — Safe and reliable food to every home.',
    offlineBanner: 'No internet connection — Cart saved locally',
    searchPlaceholder: 'Search pantry items (honey, mustard oil, ghee...)',
    featuredCategories: 'Featured Categories',
    resetFilter: 'Reset Filter',
    allProducts: 'All Products',
    categoryProducts: 'Products',
    itemsCount: 'Items',
    noProductsFound: 'No products found in this category.',
    comboDeals: 'Exclusive Combo Deals',
    saveLabel: 'Save',
    addToCart: 'Add To Cart',
    addedToast: 'Added to cart',
    orderViaChat: 'Order via Chat',
    footerDesc: 'Aura Shop is an e-commerce platform dedicated to providing safe and reliable food to every home.',
    addressLabel: 'Rampura, Dhaka, Bangladesh',
    whatsappSupport: 'WhatsApp: 01964544142',
    navHome: 'HOME',
    navMenu: 'MENU',
    navCart: 'CART',
    navAccount: 'ACCOUNT',
    navProfile: 'PROFILE',
    helloGuest: 'Hello there!',
    tapSignIn: 'Tap to Sign in / Register',
    openAdminPanel: 'Open Admin Panel',
    yourCart: 'Your Cart',
    cartEmpty: 'Your cart is empty',
    subtotal: 'Subtotal',
    proceedCheckout: 'Proceed to Checkout',
    accountTitle: 'Account & Sign In',
    myAccount: 'My Account',
    guestPrompt: 'Sign in to manage your orders and saved details.',
    loginCardTitle: 'Login or Create Account',
    emailPlaceholder: 'Email address',
    passwordPlaceholder: 'Password (min 6 characters)',
    signIn: 'Sign In',
    createAccount: 'Create New Account',
    orContinue: 'or continue with',
    googleSignIn: 'Sign in with Google',
    signOut: 'Sign Out',
    savedCartItems: 'Saved Cart Items',
    accountStatus: 'Account Status',
    activeStatus: 'Active',
    completedOrders: 'Completed Orders',
    codUnlocked: 'Lifetime Cash on Delivery Unlocked',
    codProgress: 'Complete 2 orders to unlock Lifetime Cash on Delivery',
    orderHistory: 'My Order History',
    noOrdersYet: 'No orders placed yet.',
    deleteAccount: 'Delete Account',
    deleteAccountConfirm: 'Are you sure you want to permanently delete your account? This cannot be undone.',
    privacyPolicy: 'Privacy Policy',
    playStoreKit: 'Play Store & AAB Guide',
    banglaDigitsToggle: 'Bangla Numerals (১২৩)',
    installApp: 'Install App',
    chatFab: 'সাহায্য / অর্ডার',
    chatTitle: 'Aura Shop সহায়ক',
    chatPlaceholder: 'Write here...',
    sendBtn: 'পাঠান',
    quantity: 'Quantity',
    reviewsTitle: 'Customer Reviews',
    adminTitle: 'Admin Panel',
    backToStore: 'Back to Store',
    tabBranding: 'Branding & Banners',
    tabCategories: 'Categories',
    tabProducts: 'Products',
    tabOrders: 'Orders & Settings',
    tabPlayStore: 'Play Store AAB',
  },
} as const;
