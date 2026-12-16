import React, { useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { collection, doc, getDoc, limit, onSnapshot, query, where } from 'firebase/firestore';
import { WifiOff } from 'lucide-react';
import { auth, db, handleFirestoreError, OperationType, testConnection } from './lib/firebase';
import { DEFAULT_SITE_SETTINGS, SEED_PRODUCTS } from './lib/seedData';
import { STRINGS, formatDigits, formatMoney } from './lib/i18n';
import type { CartMap, Language, Order, Product, SiteSettings } from './types/shop';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { Header } from './components/Header';
import { Storefront } from './components/Storefront';
import { ProductDetailModal } from './components/ProductDetailModal';
import { CartDrawer } from './components/CartDrawer';
import { SideDrawer } from './components/SideDrawer';
import { AccountDrawer } from './components/AccountDrawer';
import { BottomNav } from './components/BottomNav';
import { ChatAssistant, type ChatTriggerPayload } from './components/ChatAssistant';
import { AdminPanel } from './components/AdminPanel';

export default function App() {
  const isOnline = useOnlineStatus();

  const [lang, setLang] = useState<Language>(() => {
    const saved = localStorage.getItem('auraShopLang');
    return saved === 'en' ? 'en' : 'bn';
  });
  const [useBanglaDigits, setUseBanglaDigits] = useState<boolean>(
    () => localStorage.getItem('auraShopBanglaDigits') === 'true'
  );

  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);
  const [products, setProducts] = useState<Product[]>(SEED_PRODUCTS);
  const [cart, setCart] = useState<CartMap>(() => {
    try {
      return JSON.parse(localStorage.getItem('ghorerBazarCart') || '{}') as CartMap;
    } catch {
      return {};
    }
  });

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [completedCount, setCompletedCount] = useState(0);
  const [orders, setOrders] = useState<Order[]>([]);

  const [activeCategory, setActiveCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [showSearch, setShowSearch] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  const [sideMenuOpen, setSideMenuOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [adminView, setAdminView] = useState(false);
  const [chatTrigger, setChatTrigger] = useState<ChatTriggerPayload | null>(null);
  const [toast, setToast] = useState('');

  const t = STRINGS[lang];

  useEffect(() => {
    localStorage.setItem('auraShopLang', lang);
  }, [lang]);

  useEffect(() => {
    localStorage.setItem('auraShopBanglaDigits', String(useBanglaDigits));
  }, [useBanglaDigits]);

  useEffect(() => {
    localStorage.setItem('ghorerBazarCart', JSON.stringify(cart));
  }, [cart]);

  // Initial connection probe + site_settings + products live listeners
  useEffect(() => {
    void testConnection();

    const unsubSettings = onSnapshot(
      doc(db, 'site_settings', 'general'),
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as Partial<SiteSettings>;
          setSettings({
            ...DEFAULT_SITE_SETTINGS,
            ...data,
            categories:
              Array.isArray(data.categories) && data.categories.length > 0
                ? data.categories
                : DEFAULT_SITE_SETTINGS.categories,
            heroBanners:
              Array.isArray(data.heroBanners) && data.heroBanners.length > 0
                ? data.heroBanners
                : DEFAULT_SITE_SETTINGS.heroBanners,
            delivery: {
              ...DEFAULT_SITE_SETTINGS.delivery,
              ...(data.delivery || {}),
            },
          });
        }
      },
      (err) => {
        handleFirestoreError(err, OperationType.GET, 'site_settings/general');
      }
    );

    const unsubProducts = onSnapshot(
      query(collection(db, 'products'), limit(150)),
      (snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<Product, 'id'>) }))
          .sort((a, b) => (Number(a.order) || 0) - (Number(b.order) || 0));
        setProducts(list.length > 0 ? list : SEED_PRODUCTS);
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'products');
        setProducts(SEED_PRODUCTS);
      }
    );

    return () => {
      unsubSettings();
      unsubProducts();
    };
  }, []);

  // Auth listener + Admin role resolution
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);

      if (!nextUser) {
        setIsAdmin(false);
        setAdminView(false);
        setCompletedCount(0);
        setOrders([]);
        return;
      }

      let adminFound = false;
      try {
        const byUid = await getDoc(doc(db, 'admins', nextUser.uid)).catch(() => null);
        if (byUid?.exists()) adminFound = true;
        if (!adminFound && nextUser.email) {
          const byEmail = await getDoc(doc(db, 'admins', nextUser.email)).catch(() => null);
          if (byEmail?.exists()) adminFound = true;
          if (!adminFound && nextUser.email === 'shantovip7x@gmail.com' && nextUser.emailVerified) {
            adminFound = true;
          }
        }
      } catch {
        adminFound = false;
      }
      setIsAdmin(adminFound);
    });

    return unsub;
  }, []);

  // Customer completedCount & Orders live listener (gated on authReady + user)
  useEffect(() => {
    if (!authReady || !user) return;

    const unsubCustomer = onSnapshot(
      doc(db, 'customers', user.uid),
      (snap) => {
        setCompletedCount(snap.exists() ? Number(snap.data()?.completedCount) || 0 : 0);
      },
      (err) => {
        handleFirestoreError(err, OperationType.GET, `customers/${user.uid}`);
      }
    );

    const ordersQuery = isAdmin
      ? query(collection(db, 'orders'), limit(200))
      : query(collection(db, 'orders'), where('uid', '==', user.uid), limit(50));

    const unsubOrders = onSnapshot(
      ordersQuery,
      (snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<Order, 'id'>) }))
          .sort((a, b) => {
            const ta = (a.createdAt as { seconds?: number })?.seconds ?? 0;
            const tb = (b.createdAt as { seconds?: number })?.seconds ?? 0;
            return tb - ta;
          });
        setOrders(list);
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'orders');
      }
    );

    return () => {
      unsubCustomer();
      unsubOrders();
    };
  }, [authReady, user, isAdmin]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(''), 2000);
  };

  const handleAddToCart = (product: Product, qty = 1) => {
    setCart((prev) => ({
      ...prev,
      [product.id]: (prev[product.id] || 0) + qty,
    }));
    showToast(`${product.name} — ${t.addedToast}`);
  };

  const handleUpdateQty = (productId: string, delta: number) => {
    setCart((prev) => {
      const next = (prev[productId] || 0) + delta;
      if (next <= 0) {
        const copy = { ...prev };
        delete copy[productId];
        return copy;
      }
      return { ...prev, [productId]: next };
    });
  };

  const cartEntries = Object.entries(cart).filter(([, q]) => q > 0);
  const cartCount = cartEntries.reduce((sum, [, q]) => sum + q, 0);
  const cartTotal = cartEntries.reduce((sum, [id, q]) => {
    const p = products.find((item) => String(item.id) === String(id));
    return sum + (Number(p?.price) || 0) * q;
  }, 0);

  if (adminView && isAdmin) {
    return (
      <AdminPanel
        settings={settings}
        products={products}
        orders={orders}
        lang={lang}
        useBanglaDigits={useBanglaDigits}
        onBackToStore={() => setAdminView(false)}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#f4f6f8] text-[#212121]">
      <div className="max-w-[600px] lg:max-w-5xl mx-auto min-h-screen bg-[#f4f6f8] shadow-[0_0_24px_rgba(0,0,0,0.04)] relative">
        {/* Offline Network Error Banner */}
        {!isOnline && (
          <div className="bg-[#d32f2f] text-white text-xs font-semibold px-4 py-2 flex items-center justify-center gap-2">
            <WifiOff className="w-3.5 h-3.5" />
            <span>{t.offlineBanner}</span>
          </div>
        )}

        <Header
          logoUrl={settings.logoUrl}
          cartCount={cartCount}
          lang={lang}
          useBanglaDigits={useBanglaDigits}
          onToggleLang={() => setLang((l) => (l === 'bn' ? 'en' : 'bn'))}
          onOpenMenu={() => setSideMenuOpen(true)}
          onOpenCart={() => setCartOpen(true)}
          onResetHome={() => {
            setActiveCategory('All');
            setSearchQuery('');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onToggleSearch={() => setShowSearch((s) => !s)}
        />

        <Storefront
          settings={settings}
          products={products}
          activeCategory={activeCategory}
          searchQuery={searchQuery}
          showSearch={showSearch}
          lang={lang}
          useBanglaDigits={useBanglaDigits}
          onSelectCategory={(cat) => setActiveCategory(cat)}
          onSearchChange={setSearchQuery}
          onAddToCart={(p) => handleAddToCart(p, 1)}
          onSelectProduct={(p) => setSelectedProduct(p)}
        />

        {/* Floating Cart Button (Right side above bottom nav) */}
        <button
          type="button"
          onClick={() => setCartOpen(true)}
          aria-label="Floating cart summary"
          className="fixed right-3 bottom-[78px] z-30 bg-white border border-[#f68b1e] text-[#212121] rounded-full px-3.5 py-2.5 shadow-[0_4px_14px_rgba(0,0,0,0.12)] flex items-center gap-2 text-xs font-bold hover:bg-[#fff3e8] transition tabular-nums"
        >
          <span className="text-[#757575]">
            {formatDigits(cartCount, useBanglaDigits)} {lang === 'bn' ? 'টি' : 'Items'}
          </span>
          <span className="text-[#f68b1e]">
            {formatMoney(cartTotal, useBanglaDigits)}
          </span>
        </button>

        {/* Bottom Navigation */}
        <BottomNav
          activeTab={
            accountOpen ? 'account' : cartOpen ? 'cart' : sideMenuOpen ? 'menu' : 'home'
          }
          cartCount={cartCount}
          isSignedIn={!!user}
          lang={lang}
          useBanglaDigits={useBanglaDigits}
          onHome={() => {
            setActiveCategory('All');
            setAccountOpen(false);
            setCartOpen(false);
            setSideMenuOpen(false);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onMenu={() => setSideMenuOpen(true)}
          onCart={() => setCartOpen(true)}
          onAccount={() => setAccountOpen(true)}
        />

        {/* Product Detail Modal */}
        <ProductDetailModal
          product={selectedProduct}
          lang={lang}
          useBanglaDigits={useBanglaDigits}
          onClose={() => setSelectedProduct(null)}
          onAddToCart={(p, qty) => handleAddToCart(p, qty)}
          onOrderViaChat={(p, qty) =>
            setChatTrigger({
              nonce: Date.now(),
              items: [{ productId: p.id, quantity: qty }],
            })
          }
        />

        {/* Side Drawer */}
        <SideDrawer
          open={sideMenuOpen}
          user={user}
          isAdmin={isAdmin}
          categories={settings.categories}
          lang={lang}
          useBanglaDigits={useBanglaDigits}
          onClose={() => setSideMenuOpen(false)}
          onSelectCategory={(cat) => setActiveCategory(cat)}
          onOpenAccount={() => setAccountOpen(true)}
          onToggleLang={() => setLang((l) => (l === 'bn' ? 'en' : 'bn'))}
          onToggleDigits={() => setUseBanglaDigits((v) => !v)}
          onOpenAdmin={() => setAdminView(true)}
        />

        {/* Cart Drawer */}
        <CartDrawer
          open={cartOpen}
          cart={cart}
          products={products}
          lang={lang}
          useBanglaDigits={useBanglaDigits}
          onClose={() => setCartOpen(false)}
          onUpdateQty={handleUpdateQty}
          onCheckout={() => {
            const items = cartEntries.map(([productId, quantity]) => ({
              productId,
              quantity,
            }));
            setChatTrigger({ nonce: Date.now(), items });
          }}
        />

        {/* Account / Auth Drawer */}
        <AccountDrawer
          open={accountOpen}
          user={user}
          isAdmin={isAdmin}
          completedCount={completedCount}
          orders={orders}
          cartCount={cartCount}
          lang={lang}
          useBanglaDigits={useBanglaDigits}
          onClose={() => setAccountOpen(false)}
          onOpenAdmin={() => setAdminView(true)}
        />

        {/* Bengali Conversational AI Assistant */}
        <ChatAssistant
          user={user}
          products={products}
          settings={settings}
          orders={orders}
          completedCount={completedCount}
          isOnline={isOnline}
          lang={lang}
          triggerPayload={chatTrigger}
          onRequireAuth={() => setAccountOpen(true)}
        />

        {/* Toast Notification */}
        {toast && (
          <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 bg-[#212121] text-white text-xs font-semibold px-4 py-2 rounded-full shadow-lg whitespace-nowrap">
            {toast}
          </div>
        )}
      </div>
    </div>
  );
}
