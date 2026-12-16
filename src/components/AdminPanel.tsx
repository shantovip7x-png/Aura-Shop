import React, { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  ChevronDown,
  ChevronUp,
  Database,
  Edit2,
  MessageCircle,
  Plus,
  Save,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { DEFAULT_SITE_SETTINGS, SEED_PRODUCTS } from '../lib/seedData';
import { STRINGS, formatDigits, formatMoney } from '../lib/i18n';
import type {
  CategoryItem,
  Language,
  Order,
  OrderStatus,
  Product,
  SiteSettings,
} from '../types/shop';
import { SafeImage } from './SafeImage';
import { PlayStoreAABTab } from './PlayStoreAABTab';

interface AdminPanelProps {
  settings: SiteSettings;
  products: Product[];
  orders: Order[];
  lang: Language;
  useBanglaDigits: boolean;
  onBackToStore: () => void;
}

type AdminTab = 'branding' | 'categories' | 'products' | 'orders' | 'playstore';

const ORDER_STATUSES: OrderStatus[] = [
  'Pending',
  'Confirmed',
  'Processing',
  'Shipped',
  'Delivered',
  'Completed',
  'Cancelled',
  'Rejected',
];

const TAG_SUGGESTIONS = ['Best Selling', 'Combo Offer', 'New Arrival', 'Free Delivery'];

export const AdminPanel: React.FC<AdminPanelProps> = ({
  settings,
  products,
  orders,
  lang,
  useBanglaDigits,
  onBackToStore,
}) => {
  const t = STRINGS[lang];
  const [activeTab, setActiveTab] = useState<AdminTab>('branding');
  const [toast, setToast] = useState<string>('');

  // 1. Branding & Banners State
  const [logoUrl, setLogoUrl] = useState(settings.logoUrl);
  const [banners, setBanners] = useState<string[]>(settings.heroBanners);
  const [newBannerUrl, setNewBannerUrl] = useState('');
  const [brandingDirty, setBrandingDirty] = useState(false);

  useEffect(() => {
    if (!brandingDirty) {
      setLogoUrl(settings.logoUrl || '');
      setBanners(settings.heroBanners || []);
    }
  }, [settings.logoUrl, settings.heroBanners, brandingDirty]);

  // 2. Categories State
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [editingCatIndex, setEditingCatIndex] = useState<number | null>(null);
  const [catName, setCatName] = useState('');
  const [catImage, setCatImage] = useState('');
  const [deleteCatConfirmIdx, setDeleteCatConfirmIdx] = useState<number | null>(null);

  // 3. Products State
  const [prodSearch, setProdSearch] = useState('');
  const [prodCatFilter, setProdCatFilter] = useState('All');
  const [prodActiveFilter, setProdActiveFilter] = useState<'all' | 'active' | 'hidden'>('all');
  const [prodModalOpen, setProdModalOpen] = useState(false);
  const [editingProd, setEditingProd] = useState<Product | null>(null);
  const [pName, setPName] = useState('');
  const [pPrice, setPPrice] = useState('');
  const [pOldPrice, setPOldPrice] = useState('');
  const [pCat, setPCat] = useState('');
  const [pTag, setPTag] = useState('');
  const [pImage, setPImage] = useState('');
  const [pCode, setPCode] = useState('');
  const [pOrder, setPOrder] = useState('1');
  const [pActive, setPActive] = useState(true);
  const [pDesc, setPDesc] = useState('');
  const [deleteProdConfirm, setDeleteProdConfirm] = useState<Product | null>(null);

  // 4. Orders & Settings State
  const [bkash, setBkash] = useState(settings.bkash || '01917959127');
  const [nagad, setNagad] = useState(settings.nagad || '01917959127');
  const [delInside, setDelInside] = useState(String(settings.delivery?.inside ?? 70));
  const [delSub, setDelSub] = useState(String(settings.delivery?.sub ?? 100));
  const [delOutside, setDelOutside] = useState(String(settings.delivery?.outside ?? 120));
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState('All');
  const [orderDateFilter, setOrderDateFilter] = useState('');
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);

  useEffect(() => {
    setBkash(settings.bkash || '');
    setNagad(settings.nagad || '');
    setDelInside(String(settings.delivery?.inside ?? 70));
    setDelSub(String(settings.delivery?.sub ?? 100));
    setDelOutside(String(settings.delivery?.outside ?? 120));
  }, [settings]);

  const notify = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(''), 2600);
  };

  /* -------------------- Tab 1: Branding & Banners -------------------- */
  const handleSaveBranding = async () => {
    try {
      await setDoc(
        doc(db, 'site_settings', 'general'),
        {
          ...settings,
          logoUrl: logoUrl.trim(),
          heroBanners: banners.filter((b) => b.trim() !== ''),
        },
        { merge: true }
      );
      setBrandingDirty(false);
      notify(lang === 'bn' ? 'ব্র্যান্ডিং সংরক্ষণ হয়েছে' : 'Branding & banners saved.');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'site_settings/general');
      notify('Error saving branding settings.');
    }
  };

  const moveBanner = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= banners.length) return;
    const copy = [...banners];
    [copy[idx], copy[target]] = [copy[target], copy[idx]];
    setBanners(copy);
    setBrandingDirty(true);
  };

  /* -------------------- Tab 2: Categories -------------------- */
  const openAddCategory = () => {
    setEditingCatIndex(null);
    setCatName('');
    setCatImage('');
    setCatModalOpen(true);
  };

  const openEditCategory = (idx: number, cat: CategoryItem) => {
    setEditingCatIndex(idx);
    setCatName(cat.name);
    setCatImage(cat.image);
    setCatModalOpen(true);
  };

  const saveCategoryModal = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = catName.trim();
    if (!trimmed) return;

    const updatedCats = [...settings.categories];
    const oldName = editingCatIndex !== null ? updatedCats[editingCatIndex]?.name : null;

    if (editingCatIndex !== null) {
      updatedCats[editingCatIndex] = { name: trimmed, image: catImage.trim() };
    } else {
      updatedCats.push({ name: trimmed, image: catImage.trim() });
    }

    try {
      await setDoc(
        doc(db, 'site_settings', 'general'),
        { ...settings, categories: updatedCats },
        { merge: true }
      );

      // Rename products in that category if category name changed
      if (oldName && oldName !== trimmed) {
        const matching = products.filter(
          (p) => (p.category || '').toLowerCase() === oldName.toLowerCase() && !p.id.startsWith('seed-')
        );
        if (matching.length > 0) {
          const batch = writeBatch(db);
          matching.forEach((p) => {
            batch.update(doc(db, 'products', p.id), {
              category: trimmed,
              updatedAt: serverTimestamp(),
            });
          });
          await batch.commit();
        }
      }

      setCatModalOpen(false);
      notify(lang === 'bn' ? 'ক্যাটাগরি আপডেট হয়েছে' : 'Category saved.');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'site_settings/general');
      notify('Error saving category.');
    }
  };

  const moveCategory = async (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= settings.categories.length) return;
    const copy = [...settings.categories];
    [copy[idx], copy[target]] = [copy[target], copy[idx]];
    try {
      await setDoc(
        doc(db, 'site_settings', 'general'),
        { ...settings, categories: copy },
        { merge: true }
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'site_settings/general');
    }
  };

  const deleteCategory = async (idx: number) => {
    const copy = settings.categories.filter((_, i) => i !== idx);
    try {
      await setDoc(
        doc(db, 'site_settings', 'general'),
        { ...settings, categories: copy },
        { merge: true }
      );
      setDeleteCatConfirmIdx(null);
      notify('Category deleted.');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'site_settings/general');
    }
  };

  /* -------------------- Tab 3: Products -------------------- */
  const openAddProduct = () => {
    setEditingProd(null);
    setPName('');
    setPPrice('');
    setPOldPrice('');
    setPCat(settings.categories[0]?.name || 'Organic');
    setPTag('Best Selling');
    setPImage('');
    setPCode('');
    setPOrder(String(products.length + 1));
    setPActive(true);
    setPDesc('');
    setProdModalOpen(true);
  };

  const openEditProduct = (p: Product) => {
    setEditingProd(p);
    setPName(p.name);
    setPPrice(String(p.price));
    setPOldPrice(p.oldPrice ? String(p.oldPrice) : '');
    setPCat(p.category || settings.categories[0]?.name || 'Organic');
    setPTag(p.tag || '');
    setPImage(p.image || '');
    setPCode(p.code || '');
    setPOrder(String(p.order ?? 1));
    setPActive(p.active !== false);
    setPDesc(p.description || '');
    setProdModalOpen(true);
  };

  const saveProductModal = async (e: React.FormEvent) => {
    e.preventDefault();
    const priceNum = Number(pPrice);
    const oldPriceNum = pOldPrice.trim() ? Number(pOldPrice) : null;
    if (!pName.trim() || Number.isNaN(priceNum) || priceNum < 0) return;

    const payload = {
      name: pName.trim(),
      price: priceNum,
      oldPrice: oldPriceNum,
      category: pCat || 'General',
      tag: pTag.trim(),
      image: pImage.trim() || '/src/assets/images/product_mustard_oil_1797263853627.jpg',
      code: pCode.trim(),
      order: Number(pOrder) || 1,
      active: pActive,
      description: pDesc.trim(),
      updatedAt: serverTimestamp(),
    };

    try {
      if (editingProd && !editingProd.id.startsWith('seed-')) {
        await updateDoc(doc(db, 'products', editingProd.id), payload);
      } else {
        await addDoc(collection(db, 'products'), {
          ...payload,
          createdAt: serverTimestamp(),
        });
      }
      setProdModalOpen(false);
      notify(lang === 'bn' ? 'পণ্য সংরক্ষণ হয়েছে' : 'Product saved.');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'products');
      notify('Error saving product.');
    }
  };

  const toggleProductActive = async (p: Product) => {
    if (p.id.startsWith('seed-')) return;
    try {
      await updateDoc(doc(db, 'products', p.id), {
        active: !(p.active !== false),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `products/${p.id}`);
    }
  };

  const confirmDeleteProduct = async () => {
    if (!deleteProdConfirm || deleteProdConfirm.id.startsWith('seed-')) {
      setDeleteProdConfirm(null);
      return;
    }
    try {
      await deleteDoc(doc(db, 'products', deleteProdConfirm.id));
      setDeleteProdConfirm(null);
      notify('Product deleted.');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `products/${deleteProdConfirm.id}`);
    }
  };

  const seedDemoData = async () => {
    const realProducts = products.filter((p) => !p.id.startsWith('seed-'));
    if (realProducts.length > 0) {
      notify('Database already has products.');
      return;
    }
    if (!window.confirm('Seed 5 default categories and 6 demo products to Firestore?')) return;

    try {
      await setDoc(doc(db, 'site_settings', 'general'), DEFAULT_SITE_SETTINGS, { merge: true });
      const batch = writeBatch(db);
      SEED_PRODUCTS.forEach((p) => {
        const ref = doc(collection(db, 'products'));
        const { id: _ignored, ...rest } = p;
        batch.set(ref, {
          ...rest,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
      await batch.commit();
      notify('Demo categories & 6 products seeded!');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'products/seed');
      notify('Failed to seed demo data.');
    }
  };

  /* -------------------- Tab 4: Orders & Payment/Delivery Settings -------------------- */
  const savePaymentAndDelivery = async () => {
    try {
      await setDoc(
        doc(db, 'site_settings', 'general'),
        {
          ...settings,
          bkash: bkash.trim(),
          nagad: nagad.trim(),
          delivery: {
            inside: Number(delInside) || 70,
            sub: Number(delSub) || 100,
            outside: Number(delOutside) || 120,
          },
        },
        { merge: true }
      );
      notify(lang === 'bn' ? 'পেমেন্ট ও ডেলিভারি সেটিংস সংরক্ষিত' : 'Payment & delivery saved.');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'site_settings/general');
      notify('Failed to save settings.');
    }
  };

  const handleOrderStatusChange = async (order: Order, nextStatus: OrderStatus) => {
    if (order.status === nextStatus) return;

    const nextPaymentStatus =
      order.paymentMethod === 'COD'
        ? nextStatus === 'Completed'
          ? 'Paid'
          : 'Due'
        : ['Pending', 'Cancelled', 'Rejected'].includes(nextStatus)
        ? 'Unverified'
        : 'Verified';

    const delta =
      order.status !== 'Completed' && nextStatus === 'Completed'
        ? 1
        : order.status === 'Completed' && nextStatus !== 'Completed'
        ? -1
        : 0;

    try {
      await runTransaction(db, async (tx) => {
        const orderRef = doc(db, 'orders', order.id);
        const custRef = doc(db, 'customers', order.uid);
        const custSnap = delta !== 0 ? await tx.get(custRef) : null;

        tx.update(orderRef, {
          status: nextStatus,
          paymentStatus: nextPaymentStatus,
        });

        if (delta !== 0) {
          const prevCount = custSnap?.exists() ? Number(custSnap.data()?.completedCount) || 0 : 0;
          const nextCount = Math.max(0, prevCount + delta);
          if (custSnap?.exists()) {
            tx.update(custRef, { completedCount: nextCount });
          } else {
            tx.set(custRef, {
              name: order.name,
              mobile: order.mobile,
              completedCount: nextCount,
            });
          }
        }
      });
      notify(`${order.orderId} → ${nextStatus}`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `orders/${order.id}`);
      notify('Order status update failed.');
    }
  };

  /* -------------------- Computed Lists & Stats -------------------- */
  const filteredProducts = products.filter((p) => {
    const q = prodSearch.trim().toLowerCase();
    const matchesQ =
      !q ||
      p.name.toLowerCase().includes(q) ||
      (p.category || '').toLowerCase().includes(q) ||
      (p.tag || '').toLowerCase().includes(q);
    const matchesCat = prodCatFilter === 'All' || p.category === prodCatFilter;
    const matchesAct =
      prodActiveFilter === 'all' ||
      (prodActiveFilter === 'active' ? p.active !== false : p.active === false);
    return matchesQ && matchesCat && matchesAct;
  });

  const stats = {
    total: orders.length,
    pending: orders.filter((o) => o.status === 'Pending').length,
    completed: orders.filter((o) => o.status === 'Completed').length,
    cancelled: orders.filter((o) => o.status === 'Cancelled').length,
    sales: orders
      .filter((o) => o.status === 'Completed')
      .reduce((sum, o) => sum + (Number(o.total) || 0), 0),
  };

  const filteredOrders = orders.filter((o) => {
    const q = orderSearch.trim().toLowerCase();
    const matchesQ =
      !q ||
      o.orderId.toLowerCase().includes(q) ||
      o.name.toLowerCase().includes(q) ||
      o.mobile.toLowerCase().includes(q) ||
      (o.trx || '').toLowerCase().includes(q);
    const matchesStatus = orderStatusFilter === 'All' || o.status === orderStatusFilter;
    let matchesDate = true;
    if (orderDateFilter && o.createdAt && typeof (o.createdAt as { toDate?: () => Date }).toDate === 'function') {
      const iso = (o.createdAt as { toDate: () => Date }).toDate().toISOString().slice(0, 10);
      matchesDate = iso === orderDateFilter;
    }
    return matchesQ && matchesStatus && matchesDate;
  });

  const formatTimestamp = (ts: unknown): string => {
    if (!ts) return '—';
    if (typeof (ts as { toDate?: () => Date }).toDate === 'function') {
      return (ts as { toDate: () => Date }).toDate().toLocaleString();
    }
    return String(ts);
  };

  return (
    <div className="min-h-screen bg-[#f4f6f8] pb-16">
      {/* Admin Top Bar */}
      <header className="sticky top-0 z-30 bg-white border-b border-[#e0e0e0] px-4 py-3">
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBackToStore}
              className="min-w-[40px] min-h-[40px] -ml-2 flex items-center justify-center rounded-lg hover:bg-[#f4f6f8]"
              aria-label={t.backToStore}
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <h1 className="text-lg font-bold text-[#212121]">{t.adminTitle}</h1>
          </div>

          <button
            type="button"
            onClick={onBackToStore}
            className="text-xs font-semibold text-[#f68b1e] hover:underline whitespace-nowrap"
          >
            {t.backToStore}
          </button>
        </div>

        {/* Tabs */}
        <div className="max-w-5xl mx-auto mt-2 flex gap-2 overflow-x-auto no-scrollbar">
          {(
            [
              ['branding', t.tabBranding],
              ['categories', t.tabCategories],
              ['products', t.tabProducts],
              ['orders', t.tabOrders],
              ['playstore', t.tabPlayStore],
            ] as Array<[AdminTab, string]>
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold whitespace-nowrap transition ${
                activeTab === id
                  ? 'bg-[#f68b1e] text-white'
                  : 'bg-[#f4f6f8] text-[#212121] hover:bg-[#fff3e8]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </header>

      {toast && (
        <div className="fixed top-20 right-4 z-50 bg-[#212121] text-white text-xs font-semibold px-4 py-2.5 rounded-lg shadow-lg">
          {toast}
        </div>
      )}

      <div className="max-w-5xl mx-auto p-4">
        {/* TAB 1: BRANDING & BANNERS */}
        {activeTab === 'branding' && (
          <div className="space-y-4">
            <div className="bg-white border border-[#e0e0e0] rounded-lg p-4 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-[#212121]">Logo & Hero Banners</h2>
                {brandingDirty && (
                  <span className="text-xs font-semibold text-[#d87412]">Unsaved changes</span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-4 items-center">
                <div>
                  <label className="block text-xs font-semibold text-[#757575] mb-1">
                    Logo URL (optional)
                  </label>
                  <input
                    type="url"
                    value={logoUrl}
                    onChange={(e) => {
                      setLogoUrl(e.target.value);
                      setBrandingDirty(true);
                    }}
                    placeholder="https://example.com/logo.png"
                    className="w-full px-3 py-2 text-sm border border-[#e0e0e0] rounded-lg"
                  />
                </div>
                <div className="w-[140px] h-[64px] border border-[#e0e0e0] rounded-lg bg-[#fafaf9] flex items-center justify-center p-2 overflow-hidden">
                  {logoUrl ? (
                    <SafeImage src={logoUrl} alt="Logo preview" className="max-h-full max-w-full object-contain" />
                  ) : (
                    <span className="text-xs font-bold text-[#f68b1e]">AURA SHOP</span>
                  )}
                </div>
              </div>

              <div className="border-t border-[#e0e0e0] pt-4 space-y-3">
                <h3 className="text-sm font-bold text-[#212121]">Hero Banners</h3>

                {banners.map((url, idx) => (
                  <div
                    key={`${url}-${idx}`}
                    className="flex flex-wrap sm:flex-nowrap items-center gap-3 p-2.5 border border-[#e0e0e0] rounded-lg"
                  >
                    <SafeImage
                      src={url}
                      alt={`Banner ${idx + 1}`}
                      className="w-[120px] h-[48px] rounded object-cover bg-[#fafaf9] shrink-0"
                    />
                    <input
                      type="text"
                      value={url}
                      onChange={(e) => {
                        const copy = [...banners];
                        copy[idx] = e.target.value;
                        setBanners(copy);
                        setBrandingDirty(true);
                      }}
                      className="flex-1 min-w-[180px] px-2.5 py-1.5 text-xs border border-[#e0e0e0] rounded"
                    />
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => moveBanner(idx, -1)}
                        className="p-1.5 rounded border border-[#e0e0e0] hover:bg-[#f4f6f8]"
                        aria-label="Move up"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveBanner(idx, 1)}
                        className="p-1.5 rounded border border-[#e0e0e0] hover:bg-[#f4f6f8]"
                        aria-label="Move down"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setBanners(banners.filter((_, i) => i !== idx));
                          setBrandingDirty(true);
                        }}
                        className="p-1.5 rounded border border-[#e0e0e0] text-[#d32f2f] hover:bg-[#ffebee]"
                        aria-label="Remove banner"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}

                {/* Add Banner */}
                <div className="p-3 bg-[#f4f6f8] rounded-lg space-y-2">
                  <div className="flex gap-2">
                    <input
                      type="url"
                      value={newBannerUrl}
                      onChange={(e) => setNewBannerUrl(e.target.value)}
                      placeholder="Add banner image URL (600x240 recommended)"
                      className="flex-1 px-3 py-2 text-xs bg-white border border-[#e0e0e0] rounded-lg"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (!newBannerUrl.trim()) return;
                        setBanners([...banners, newBannerUrl.trim()]);
                        setNewBannerUrl('');
                        setBrandingDirty(true);
                      }}
                      className="px-3 py-2 rounded-lg bg-[#212121] text-white text-xs font-bold whitespace-nowrap"
                    >
                      Add Banner
                    </button>
                  </div>
                  {newBannerUrl.trim() && (
                    <div className="w-full max-w-[600px] aspect-[600/240] rounded overflow-hidden border border-[#e0e0e0]">
                      <SafeImage src={newBannerUrl} alt="New banner preview" className="w-full h-full object-cover" />
                    </div>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={handleSaveBranding}
                className="px-5 py-2.5 rounded-lg bg-[#f68b1e] hover:bg-[#d87412] text-white font-bold text-sm inline-flex items-center gap-2"
              >
                <Save className="w-4 h-4" />
                <span>Save Branding & Banners</span>
              </button>
            </div>
          </div>
        )}

        {/* TAB 2: CATEGORIES */}
        {activeTab === 'categories' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-[#212121]">
                Categories ({settings.categories.length})
              </h2>
              <button
                type="button"
                onClick={openAddCategory}
                className="px-3.5 py-2 rounded-lg bg-[#f68b1e] text-white text-xs font-bold inline-flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>Add Category</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {settings.categories.map((cat, idx) => {
                const count = products.filter(
                  (p) => (p.category || '').toLowerCase() === cat.name.toLowerCase()
                ).length;

                return (
                  <div
                    key={`${cat.name}-${idx}`}
                    className="bg-white border border-[#e0e0e0] rounded-lg p-3 flex items-center gap-3"
                  >
                    <SafeImage
                      src={cat.image}
                      alt={cat.name}
                      className="w-[52px] h-[52px] rounded-full object-cover border border-[#e0e0e0] shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-bold text-[#212121] truncate">{cat.name}</div>
                      <div className="text-xs text-[#757575] tabular-nums">{count} products</div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => moveCategory(idx, -1)}
                        className="p-1.5 rounded border border-[#e0e0e0] hover:bg-[#f4f6f8]"
                        aria-label="Move category up"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveCategory(idx, 1)}
                        className="p-1.5 rounded border border-[#e0e0e0] hover:bg-[#f4f6f8]"
                        aria-label="Move category down"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditCategory(idx, cat)}
                        className="p-1.5 rounded border border-[#e0e0e0] hover:bg-[#fff3e8]"
                        aria-label="Edit category"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteCatConfirmIdx(idx)}
                        className="p-1.5 rounded border border-[#e0e0e0] text-[#d32f2f] hover:bg-[#ffebee]"
                        aria-label="Delete category"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 3: PRODUCTS */}
        {activeTab === 'products' && (
          <div className="space-y-4">
            <div className="bg-white border border-[#e0e0e0] rounded-lg p-3 flex flex-wrap items-center gap-2.5">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="w-4 h-4 text-[#757575] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={prodSearch}
                  onChange={(e) => setProdSearch(e.target.value)}
                  placeholder="Search by name, category, or tag..."
                  className="w-full pl-9 pr-3 py-2 text-xs border border-[#e0e0e0] rounded-lg"
                />
              </div>

              <select
                value={prodCatFilter}
                onChange={(e) => setProdCatFilter(e.target.value)}
                className="px-3 py-2 text-xs border border-[#e0e0e0] rounded-lg bg-white"
              >
                <option value="All">All Categories</option>
                {settings.categories.map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>

              <select
                value={prodActiveFilter}
                onChange={(e) => setProdActiveFilter(e.target.value as 'all' | 'active' | 'hidden')}
                className="px-3 py-2 text-xs border border-[#e0e0e0] rounded-lg bg-white"
              >
                <option value="all">All Status</option>
                <option value="active">Active Only</option>
                <option value="hidden">Hidden Only</option>
              </select>

              <button
                type="button"
                onClick={openAddProduct}
                className="px-3.5 py-2 rounded-lg bg-[#f68b1e] text-white text-xs font-bold inline-flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>Add Product</span>
              </button>

              {products.filter((p) => !p.id.startsWith('seed-')).length === 0 && (
                <button
                  type="button"
                  onClick={seedDemoData}
                  className="px-3 py-2 rounded-lg border border-[#f68b1e] text-[#d87412] text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <Database className="w-3.5 h-3.5" />
                  <span>Seed Default Demo Data</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {filteredProducts.map((p) => (
                <div
                  key={p.id}
                  className="bg-white border border-[#e0e0e0] rounded-lg p-3 flex items-center gap-3"
                >
                  <SafeImage
                    src={p.image}
                    alt={p.name}
                    className="w-[76px] h-[76px] rounded border border-[#e0e0e0] object-cover shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5 text-[11px] text-[#757575]">
                      <span>{p.category}</span>
                      {p.tag && (
                        <>
                          <span>·</span>
                          <span className="text-[#d87412] font-semibold">{p.tag}</span>
                        </>
                      )}
                      <span>· #{p.order}</span>
                    </div>
                    <div className="text-sm font-bold text-[#212121] truncate mt-0.5">
                      {p.name}
                    </div>
                    <div className="flex items-baseline gap-2 mt-1 tabular-nums">
                      <span className="text-sm font-bold text-[#f68b1e]">
                        {formatMoney(p.price, useBanglaDigits)}
                      </span>
                      {p.oldPrice && (
                        <span className="text-xs text-[#757575] line-through">
                          {formatMoney(p.oldPrice, useBanglaDigits)}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-col items-end gap-2 shrink-0">
                    <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={p.active !== false}
                        onChange={() => toggleProductActive(p)}
                        className="accent-[#f68b1e]"
                      />
                      <span>{p.active !== false ? 'Active' : 'Hidden'}</span>
                    </label>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEditProduct(p)}
                        className="p-1.5 rounded border border-[#e0e0e0] hover:bg-[#fff3e8]"
                        aria-label="Edit product"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteProdConfirm(p)}
                        className="p-1.5 rounded border border-[#e0e0e0] text-[#d32f2f] hover:bg-[#ffebee]"
                        aria-label="Delete product"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 4: ORDERS & PAYMENT/DELIVERY SETTINGS */}
        {activeTab === 'orders' && (
          <div className="space-y-4">
            {/* Payment & Delivery Settings */}
            <div className="bg-white border border-[#e0e0e0] rounded-lg p-4 space-y-3">
              <h2 className="text-sm font-bold text-[#212121]">
                Payment & Delivery Settings
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-[#757575] mb-1">
                    bKash Number
                  </label>
                  <input
                    type="text"
                    value={bkash}
                    onChange={(e) => setBkash(e.target.value)}
                    placeholder="01917959127"
                    className="w-full px-2.5 py-2 text-xs border border-[#e0e0e0] rounded"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#757575] mb-1">
                    Nagad Number
                  </label>
                  <input
                    type="text"
                    value={nagad}
                    onChange={(e) => setNagad(e.target.value)}
                    placeholder="01917959127"
                    className="w-full px-2.5 py-2 text-xs border border-[#e0e0e0] rounded"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#757575] mb-1">
                    Inside Dhaka (৳)
                  </label>
                  <input
                    type="number"
                    value={delInside}
                    onChange={(e) => setDelInside(e.target.value)}
                    className="w-full px-2.5 py-2 text-xs border border-[#e0e0e0] rounded tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#757575] mb-1">
                    Sub-Dhaka (৳)
                  </label>
                  <input
                    type="number"
                    value={delSub}
                    onChange={(e) => setDelSub(e.target.value)}
                    className="w-full px-2.5 py-2 text-xs border border-[#e0e0e0] rounded tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#757575] mb-1">
                    Outside Dhaka (৳)
                  </label>
                  <input
                    type="number"
                    value={delOutside}
                    onChange={(e) => setDelOutside(e.target.value)}
                    className="w-full px-2.5 py-2 text-xs border border-[#e0e0e0] rounded tabular-nums"
                  />
                </div>
              </div>
              <button
                type="button"
                onClick={savePaymentAndDelivery}
                className="px-4 py-2 rounded-lg bg-[#f68b1e] hover:bg-[#d87412] text-white text-xs font-bold inline-flex items-center gap-1.5"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Save Settings</span>
              </button>
            </div>

            {/* Stats Line */}
            <div className="bg-white border border-[#e0e0e0] rounded-lg px-4 py-3 text-xs font-semibold text-[#212121] tabular-nums">
              Total {formatDigits(stats.total, useBanglaDigits)} · Pending{' '}
              {formatDigits(stats.pending, useBanglaDigits)} · Completed{' '}
              {formatDigits(stats.completed, useBanglaDigits)} · Cancelled{' '}
              {formatDigits(stats.cancelled, useBanglaDigits)} · Sales{' '}
              <span className="text-[#388e3c]">
                {formatMoney(stats.sales, useBanglaDigits)}
              </span>
            </div>

            {/* Order Filters */}
            <div className="bg-white border border-[#e0e0e0] rounded-lg p-3 flex flex-wrap gap-2.5">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="w-4 h-4 text-[#757575] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={orderSearch}
                  onChange={(e) => setOrderSearch(e.target.value)}
                  placeholder="Search ID, name, mobile, or TRX..."
                  className="w-full pl-9 pr-3 py-2 text-xs border border-[#e0e0e0] rounded-lg"
                />
              </div>
              <select
                value={orderStatusFilter}
                onChange={(e) => setOrderStatusFilter(e.target.value)}
                className="px-3 py-2 text-xs border border-[#e0e0e0] rounded-lg bg-white"
              >
                <option value="All">All Statuses</option>
                {ORDER_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              <input
                type="date"
                value={orderDateFilter}
                onChange={(e) => setOrderDateFilter(e.target.value)}
                className="px-3 py-2 text-xs border border-[#e0e0e0] rounded-lg bg-white"
              />
            </div>

            {/* Expandable Orders */}
            <div className="space-y-2.5">
              {filteredOrders.length === 0 ? (
                <div className="bg-white border border-[#e0e0e0] rounded-lg p-8 text-center text-xs text-[#757575]">
                  No matching orders found.
                </div>
              ) : (
                filteredOrders.map((ord) => {
                  const isOpen = expandedOrderId === ord.orderId;
                  return (
                    <div
                      key={ord.id}
                      className="bg-white border border-[#e0e0e0] rounded-lg p-3.5 space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => setExpandedOrderId(isOpen ? null : ord.orderId)}
                          className="flex items-center gap-2 text-left"
                        >
                          {isOpen ? (
                            <ChevronUp className="w-4 h-4 text-[#757575]" />
                          ) : (
                            <ChevronDown className="w-4 h-4 text-[#757575]" />
                          )}
                          <div>
                            <div className="text-sm font-bold text-[#212121]">
                              {ord.orderId} · {ord.name} ({ord.mobile})
                            </div>
                            <div className="text-xs text-[#757575] tabular-nums">
                              {ord.productName} × {ord.quantity} ·{' '}
                              <span className="font-bold text-[#f68b1e]">
                                {formatMoney(ord.total, useBanglaDigits)}
                              </span>{' '}
                              · {ord.paymentMethod} ({ord.paymentStatus})
                            </div>
                          </div>
                        </button>

                        <div className="flex items-center gap-2">
                          <a
                            href={`https://wa.me/88${ord.mobile}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-2.5 py-1.5 rounded bg-[#e8f5e9] text-[#388e3c] text-xs font-bold inline-flex items-center gap-1"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            <span>WhatsApp</span>
                          </a>

                          <select
                            value={ord.status}
                            onChange={(e) =>
                              handleOrderStatusChange(ord, e.target.value as OrderStatus)
                            }
                            className="px-2.5 py-1.5 text-xs font-bold border border-[#e0e0e0] rounded bg-white"
                          >
                            {ORDER_STATUSES.map((s) => (
                              <option key={s} value={s}>
                                {s}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      {isOpen && (
                        <div className="pt-2.5 border-t border-[#f0f0f0] grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs text-[#424242] tabular-nums">
                          <div>
                            <strong>Order ID:</strong> {ord.orderId}
                          </div>
                          <div>
                            <strong>Mobile:</strong> {ord.mobile}
                          </div>
                          <div>
                            <strong>District / Thana / Village:</strong> {ord.district} /{' '}
                            {ord.thana || '—'} / {ord.village || '—'}
                          </div>
                          <div>
                            <strong>Address:</strong> {ord.address}
                          </div>
                          <div>
                            <strong>Product:</strong> {ord.productName} ({ord.productCode})
                          </div>
                          <div>
                            <strong>Size / Qty:</strong> {ord.size || '—'} / {ord.quantity}
                          </div>
                          <div>
                            <strong>Unit / Delivery / Total:</strong> {formatMoney(ord.unitPrice)} +{' '}
                            {formatMoney(ord.deliveryCharge)} = {formatMoney(ord.total)}
                          </div>
                          <div>
                            <strong>Payment:</strong> {ord.paymentMethod} ({ord.paymentStatus}) ·
                            TRX: {ord.trx || '—'}
                          </div>
                          <div className="sm:col-span-2">
                            <strong>Created At:</strong> {formatTimestamp(ord.createdAt)}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* TAB 5: PLAY STORE AAB KIT */}
        {activeTab === 'playstore' && <PlayStoreAABTab lang={lang} />}
      </div>

      {/* Category Modal */}
      {catModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={saveCategoryModal}
            className="bg-white rounded-xl max-w-sm w-full p-5 space-y-3 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold">
                {editingCatIndex !== null ? 'Edit Category' : 'Add Category'}
              </h3>
              <button type="button" onClick={() => setCatModalOpen(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>

            <input
              type="text"
              required
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              placeholder="Category Name"
              className="w-full px-3 py-2 text-sm border border-[#e0e0e0] rounded-lg"
            />
            <input
              type="url"
              value={catImage}
              onChange={(e) => setCatImage(e.target.value)}
              placeholder="Icon Image URL"
              className="w-full px-3 py-2 text-sm border border-[#e0e0e0] rounded-lg"
            />
            {catImage && (
              <div className="flex justify-center">
                <SafeImage
                  src={catImage}
                  alt="Category icon preview"
                  className="w-16 h-16 rounded-full object-cover border border-[#e0e0e0]"
                />
              </div>
            )}
            <button
              type="submit"
              className="w-full py-2.5 rounded-lg bg-[#f68b1e] text-white font-bold text-sm"
            >
              Save Category
            </button>
          </form>
        </div>
      )}

      {/* Delete Category Confirmation */}
      {deleteCatConfirmIdx !== null && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-sm w-full p-5 space-y-3 shadow-xl">
            <h3 className="text-base font-bold text-[#d32f2f]">Delete Category?</h3>
            <p className="text-xs text-[#424242]">
              {(() => {
                const targetCat = settings.categories[deleteCatConfirmIdx];
                const usedCount = products.filter(
                  (p) => (p.category || '').toLowerCase() === (targetCat?.name || '').toLowerCase()
                ).length;
                return usedCount > 0
                  ? `Warning: ${usedCount} products currently belong to "${targetCat?.name}". Are you sure you want to remove this category?`
                  : `Remove "${targetCat?.name}" from featured categories?`;
              })()}
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => deleteCategory(deleteCatConfirmIdx)}
                className="flex-1 py-2 rounded-lg bg-[#d32f2f] text-white text-xs font-bold"
              >
                Delete
              </button>
              <button
                type="button"
                onClick={() => setDeleteCatConfirmIdx(null)}
                className="flex-1 py-2 rounded-lg border border-[#e0e0e0] text-xs font-semibold"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add/Edit Product Modal */}
      {prodModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={saveProductModal}
            className="bg-white rounded-xl max-w-md w-full max-h-[90dvh] overflow-y-auto p-5 space-y-3 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold">
                {editingProd ? 'Edit Product' : 'Add Product'}
              </h3>
              <button type="button" onClick={() => setProdModalOpen(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>

            <input
              type="text"
              required
              value={pName}
              onChange={(e) => setPName(e.target.value)}
              placeholder="Product Title"
              className="w-full px-3 py-2 text-sm border border-[#e0e0e0] rounded-lg"
            />

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <input
                  type="number"
                  required
                  min="0"
                  value={pPrice}
                  onChange={(e) => setPPrice(e.target.value)}
                  placeholder="Price (৳)"
                  className="w-full px-3 py-2 text-sm border border-[#e0e0e0] rounded-lg"
                />
              </div>
              <div>
                <input
                  type="number"
                  min="0"
                  value={pOldPrice}
                  onChange={(e) => setPOldPrice(e.target.value)}
                  placeholder="Old Price (optional)"
                  className="w-full px-3 py-2 text-sm border border-[#e0e0e0] rounded-lg"
                />
              </div>
            </div>
            {pOldPrice && Number(pOldPrice) <= Number(pPrice) && (
              <p className="text-[11px] text-[#d87412]">
                Hint: Old Price should be higher than current Price to show a discount badge.
              </p>
            )}

            <div className="grid grid-cols-2 gap-2.5">
              <select
                value={pCat}
                onChange={(e) => setPCat(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#e0e0e0] rounded-lg bg-white"
              >
                {settings.categories.map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>

              <div>
                <input
                  list="aura-tag-list"
                  value={pTag}
                  onChange={(e) => setPTag(e.target.value)}
                  placeholder="Tag (e.g. Best Selling)"
                  className="w-full px-3 py-2 text-sm border border-[#e0e0e0] rounded-lg"
                />
                <datalist id="aura-tag-list">
                  {TAG_SUGGESTIONS.map((s) => (
                    <option key={s} value={s} />
                  ))}
                </datalist>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="text"
                value={pCode}
                onChange={(e) => setPCode(e.target.value)}
                placeholder="Product Code (optional)"
                className="w-full px-3 py-2 text-sm border border-[#e0e0e0] rounded-lg"
              />
              <input
                type="number"
                value={pOrder}
                onChange={(e) => setPOrder(e.target.value)}
                placeholder="Sort Order #"
                className="w-full px-3 py-2 text-sm border border-[#e0e0e0] rounded-lg"
              />
            </div>

            <input
              type="text"
              value={pImage}
              onChange={(e) => setPImage(e.target.value)}
              placeholder="Image URL"
              className="w-full px-3 py-2 text-sm border border-[#e0e0e0] rounded-lg"
            />
            {pImage && (
              <div className="flex justify-center">
                <SafeImage
                  src={pImage}
                  alt="Product preview"
                  className="w-24 h-24 rounded-lg object-cover border border-[#e0e0e0]"
                />
              </div>
            )}

            <textarea
              rows={2}
              value={pDesc}
              onChange={(e) => setPDesc(e.target.value)}
              placeholder="Description (optional)"
              className="w-full px-3 py-2 text-sm border border-[#e0e0e0] rounded-lg"
            />

            <label className="flex items-center gap-2 text-sm font-medium">
              <input
                type="checkbox"
                checked={pActive}
                onChange={(e) => setPActive(e.target.checked)}
                className="accent-[#f68b1e]"
              />
              <span>Active (visible in storefront)</span>
            </label>

            <button
              type="submit"
              className="w-full py-2.5 rounded-lg bg-[#f68b1e] text-white font-bold text-sm"
            >
              Save Product
            </button>
          </form>
        </div>
      )}

      {/* Delete Product Confirm */}
      {deleteProdConfirm && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-sm w-full p-5 space-y-3 shadow-xl">
            <h3 className="text-base font-bold text-[#d32f2f]">Delete Product?</h3>
            <p className="text-xs text-[#424242]">
              Permanently remove &ldquo;{deleteProdConfirm.name}&rdquo;?
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={confirmDeleteProduct}
                className="flex-1 py-2 rounded-lg bg-[#d32f2f] text-white text-xs font-bold"
              >
                Delete
              </button>
              <button
                type="button"
                onClick={() => setDeleteProdConfirm(null)}
                className="flex-1 py-2 rounded-lg border border-[#e0e0e0] text-xs font-semibold"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
