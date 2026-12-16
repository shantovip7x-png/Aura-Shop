import React, { useEffect, useRef, useState } from 'react';
import { MessageCircle, X } from 'lucide-react';
import type { User } from 'firebase/auth';
import { collection, doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import type {
  DeliveryZone,
  Language,
  Order,
  PaymentMethod,
  Product,
  SiteSettings,
} from '../types/shop';

export interface ChatTriggerPayload {
  nonce: number;
  items?: Array<{ productId: string; quantity: number }>;
}

interface ChatAssistantProps {
  user: User | null;
  products: Product[];
  settings: SiteSettings;
  orders: Order[];
  completedCount: number;
  isOnline: boolean;
  lang: Language;
  triggerPayload: ChatTriggerPayload | null;
  onRequireAuth: () => void;
  onOrderCreated?: (orderId: string) => void;
}

interface ChatMessage {
  id: string;
  text: string;
  me?: boolean;
}

interface ChipItem {
  label: string;
  onClick: () => void;
}

type OrderField =
  | 'name'
  | 'district'
  | 'thana'
  | 'village'
  | 'address'
  | 'mobile'
  | 'product'
  | 'size'
  | 'quantity'
  | 'zone'
  | 'paymentMethod'
  | 'trx';

interface DraftOrder {
  name?: string;
  district?: string;
  thana?: string;
  village?: string;
  address?: string;
  mobile?: string;
  product?: string;
  size?: string;
  quantity?: number;
  zone?: DeliveryZone;
  paymentMethod?: PaymentMethod;
  trx?: string;
  pre?: { product?: string; quantity?: number };
}

const ZONE_LABELS: Record<DeliveryZone, string> = {
  inside: 'ঢাকার ভিতরে',
  sub: 'সাব-ঢাকা',
  outside: 'ঢাকার বাইরে',
};

const FIELD_ORDER: OrderField[] = [
  'name',
  'district',
  'thana',
  'village',
  'address',
  'mobile',
  'product',
  'size',
  'quantity',
  'zone',
  'paymentMethod',
  'trx',
];

const FIELD_PROMPTS: Record<OrderField, string> = {
  name: 'আপনার নাম',
  district: 'জেলা',
  thana: 'থানা/উপজেলা (ঐচ্ছিক)',
  village: 'গ্রাম (ঐচ্ছিক)',
  address: 'সম্পূর্ণ ডেলিভারি ঠিকানা',
  mobile: 'মোবাইল নম্বর (01XXXXXXXXX)',
  product: 'প্রোডাক্ট বেছে নিন',
  size: 'সাইজ (প্রযোজ্য না হলে "নেই")',
  quantity: 'পরিমাণ (সংখ্যা)',
  zone: 'ডেলিভারি এলাকা',
  paymentMethod: 'পেমেন্ট পদ্ধতি',
  trx: 'TRX নম্বর',
};

export const ChatAssistant: React.FC<ChatAssistantProps> = ({
  user,
  products,
  settings,
  orders,
  completedCount,
  isOnline,
  triggerPayload,
  onRequireAuth,
  onOrderCreated,
}) => {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [chips, setChips] = useState<ChipItem[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [step, setStep] = useState<OrderField | null>(null);
  const [reviewMode, setReviewMode] = useState(false);

  const draftRef = useRef<DraftOrder>({});
  const orderDocRef = useRef<ReturnType<typeof doc> | null>(null);
  const busySubmitRef = useRef(false);
  const prevOrdersRef = useRef<Order[]>([]);
  const logEndRef = useRef<HTMLDivElement | null>(null);

  const activeProducts = products.filter((p) => p.active !== false);

  const getZoneFee = (z: DeliveryZone): number => {
    const defaults: Record<DeliveryZone, number> = { inside: 70, sub: 100, outside: 120 };
    return Number(settings.delivery?.[z] ?? defaults[z]);
  };

  const say = (text: string, me = false) => {
    setMessages((prev) => [
      ...prev,
      { id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, text, me },
    ]);
  };

  useEffect(() => {
    logEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, chips, open]);

  // Real-time status change notification in chat
  useEffect(() => {
    const oldList = prevOrdersRef.current;
    if (oldList.length > 0 && orders.length > 0) {
      orders.forEach((current) => {
        const previous = oldList.find((o) => o.orderId === current.orderId);
        if (previous && previous.status !== current.status) {
          say(`${current.orderId} অবস্থা: ${current.status}`);
        }
      });
    }
    prevOrdersRef.current = orders;
  }, [orders]);

  const showMainMenu = () => {
    setStep(null);
    setReviewMode(false);
    setChips([
      { label: 'অর্ডার করব', onClick: () => beginOrderFlow() },
      {
        label: 'ডেলিভারি চার্জ',
        onClick: () =>
          say(
            (['inside', 'sub', 'outside'] as DeliveryZone[])
              .map((z) => `${ZONE_LABELS[z]}: ৳${getZoneFee(z)}`)
              .join('\n')
          ),
      },
      {
        label: 'পেমেন্ট ও COD',
        onClick: () =>
          say(
            `bKash/Nagad-এ ডেলিভারি চার্জ পাঠিয়ে TRX নম্বর দিন।\n\nComplete your first 2 orders successfully, and you will unlock Lifetime Cash on Delivery.`
          ),
      },
      {
        label: 'আমার অর্ডার',
        onClick: () => {
          if (!user) {
            say('অর্ডার দেখতে সাইন ইন করুন।');
            return;
          }
          if (orders.length === 0) {
            say('এখনো কোনো অর্ডার নেই।');
            return;
          }
          say(
            orders
              .map(
                (x) =>
                  `${x.orderId} — ${x.productName} — ৳${x.total}\nঅবস্থা: ${x.status}`
              )
              .join('\n\n')
          );
        },
      },
      {
        label: 'WhatsApp',
        onClick: () => {
          say('For any other questions, contact our WhatsApp support.\n01964544142');
          window.open('https://wa.me/8801964544142', '_blank', 'noopener,noreferrer');
        },
      },
    ]);
  };

  const askNextStep = (currentDraft: DraftOrder) => {
    const nextField = FIELD_ORDER.find(
      (k) => !(k in currentDraft) && !(k === 'trx' && currentDraft.paymentMethod === 'COD')
    );

    if (!nextField) {
      showReview(currentDraft);
      return;
    }

    setStep(nextField);
    setReviewMode(false);
    say(FIELD_PROMPTS[nextField]);

    if (nextField === 'product') {
      setChips([
        ...activeProducts.map((p) => ({
          label: `${p.name} ৳${p.price}`,
          onClick: () => setFieldValue('product', p.id, p.name, currentDraft),
        })),
        { label: 'বাতিল', onClick: showMainMenu },
      ]);
      return;
    }

    if (nextField === 'zone') {
      setChips([
        ...(['inside', 'sub', 'outside'] as DeliveryZone[]).map((z) => ({
          label: `${ZONE_LABELS[z]} ৳${getZoneFee(z)}`,
          onClick: () => setFieldValue('zone', z, ZONE_LABELS[z], currentDraft),
        })),
        { label: 'বাতিল', onClick: showMainMenu },
      ]);
      return;
    }

    if (nextField === 'paymentMethod') {
      void setupPaymentChips(currentDraft);
      return;
    }

    if (nextField === 'thana' || nextField === 'village') {
      setChips([
        { label: 'বাদ দিন', onClick: () => setFieldValue(nextField, '', '—', currentDraft) },
        { label: 'বাতিল', onClick: showMainMenu },
      ]);
      return;
    }

    setChips([{ label: 'বাতিল', onClick: showMainMenu }]);
  };

  const setupPaymentChips = async (currentDraft: DraftOrder) => {
    let customerCompleted = completedCount;
    if (user) {
      try {
        const snap = await getDoc(doc(db, 'customers', user.uid));
        if (snap.exists()) {
          customerCompleted = Number(snap.data()?.completedCount) || 0;
        }
      } catch {
        // Use cached completedCount
      }
    }

    const methods: ChipItem[] = [];
    const zoneFee = getZoneFee(currentDraft.zone || 'inside');

    if (settings.bkash) {
      methods.push({
        label: 'bKash',
        onClick: () => {
          say(`${settings.bkash} নম্বরে ডেলিভারি চার্জ ৳${zoneFee} পাঠান।`);
          setFieldValue('paymentMethod', 'bKash', 'bKash', currentDraft);
        },
      });
    }

    if (settings.nagad) {
      methods.push({
        label: 'Nagad',
        onClick: () => {
          say(`${settings.nagad} নম্বরে ডেলিভারি চার্জ ৳${zoneFee} পাঠান।`);
          setFieldValue('paymentMethod', 'Nagad', 'Nagad', currentDraft);
        },
      });
    }

    if (customerCompleted >= 2) {
      methods.push({
        label: 'Cash on Delivery',
        onClick: () => setFieldValue('paymentMethod', 'COD', 'Cash on Delivery', currentDraft),
      });
    } else {
      say(
        'Complete your first 2 orders successfully, and you will unlock Lifetime Cash on Delivery.'
      );
    }

    if (methods.length === 0) {
      say('পেমেন্ট নম্বর এখনো সেট করা হয়নি। WhatsApp-এ যোগাযোগ করুন: 01964544142');
    }

    setChips([...methods, { label: 'বাতিল', onClick: showMainMenu }]);
  };

  const setFieldValue = (
    field: OrderField,
    value: string | number,
    label?: string,
    baseDraft?: DraftOrder
  ) => {
    const nextDraft: DraftOrder = { ...(baseDraft || draftRef.current), [field]: value };
    draftRef.current = nextDraft;
    say(label ?? String(value), true);
    askNextStep(nextDraft);
  };

  const showReview = (currentDraft: DraftOrder) => {
    const p = activeProducts.find((item) => item.id === currentDraft.product);
    if (!p) {
      const cleaned = { ...currentDraft };
      delete cleaned.product;
      draftRef.current = cleaned;
      askNextStep(cleaned);
      return;
    }

    setStep(null);
    setReviewMode(true);

    const zone = currentDraft.zone || 'inside';
    const quantity = Number(currentDraft.quantity) || 1;
    const unitPrice = Number(p.price) || 0;
    const deliveryCharge = getZoneFee(zone);
    const total = unitPrice * quantity + deliveryCharge;
    const productCode = p.code || p.id;

    const lines = FIELD_ORDER.filter(
      (k) => k !== 'product' && !(k === 'trx' && currentDraft.paymentMethod === 'COD')
    ).map((k) => {
      const label = FIELD_PROMPTS[k].split(' (')[0];
      const val = k === 'zone' ? ZONE_LABELS[zone] : currentDraft[k] || '—';
      return `${label}: ${val}`;
    });

    say(
      `যাচাই করুন:\n${lines.join('\n')}\nপ্রোডাক্ট: ${p.name} (${productCode})\nদাম: ৳${unitPrice}\nডেলিভারি: ৳${deliveryCharge}\nমোট: ৳${total}`
    );

    const editChips: ChipItem[] = FIELD_ORDER.filter((k) => k in currentDraft).map((k) => ({
      label: `✎ ${FIELD_PROMPTS[k].split(' (')[0]}`,
      onClick: () => {
        const updated = { ...draftRef.current };
        delete updated[k];
        if (k === 'zone' || k === 'paymentMethod') {
          delete updated.paymentMethod;
          delete updated.trx;
        }
        draftRef.current = updated;
        askNextStep(updated);
      },
    }));

    setChips([
      {
        label: 'অর্ডার জমা দিন',
        onClick: () => void submitOrder(currentDraft, p, unitPrice, quantity, deliveryCharge, total),
      },
      ...editChips,
      { label: 'বাতিল', onClick: showMainMenu },
    ]);
  };

  const submitOrder = async (
    currentDraft: DraftOrder,
    product: Product,
    unitPrice: number,
    quantity: number,
    deliveryCharge: number,
    total: number
  ) => {
    if (busySubmitRef.current || !user) return;
    if (!isOnline || !navigator.onLine) {
      say('ইন্টারনেট সংযোগ নেই। ইন্টারনেট যাচাই করে আবার চেষ্টা করুন।');
      return;
    }

    busySubmitRef.current = true;
    say('জমা হচ্ছে…');

    if (!orderDocRef.current) {
      orderDocRef.current = doc(collection(db, 'orders'));
    }

    const ref = orderDocRef.current;
    const orderId = 'AS-' + ref.id.slice(0, 8).toUpperCase();
    const paymentMethod = currentDraft.paymentMethod || 'bKash';

    const payload = {
      orderId,
      uid: user.uid,
      name: currentDraft.name || '',
      district: currentDraft.district || '',
      thana: currentDraft.thana || '',
      village: currentDraft.village || '',
      address: currentDraft.address || '',
      mobile: currentDraft.mobile || '',
      productName: product.name,
      productCode: product.code || product.id,
      unitPrice,
      quantity,
      deliveryCharge,
      total,
      zone: currentDraft.zone || 'inside',
      paymentMethod,
      paymentStatus: paymentMethod === 'COD' ? 'Due' : 'Unverified',
      trx: paymentMethod === 'COD' ? '' : currentDraft.trx || '',
      size: currentDraft.size || 'নেই',
      status: 'Pending',
      createdAt: serverTimestamp(),
    };

    try {
      await setDoc(ref, payload);
      // Ensure customer record exists without overwriting completedCount
      const custRef = doc(db, 'customers', user.uid);
      const custSnap = await getDoc(custRef).catch(() => null);
      if (custSnap && !custSnap.exists()) {
        await setDoc(custRef, {
          name: payload.name,
          mobile: payload.mobile,
          completedCount: 0,
        }).catch(() => undefined);
      }

      say(`অর্ডার জমা হয়েছে (অনুমোদনের অপেক্ষায়)। অর্ডার আইডি: ${orderId}`);
      draftRef.current = {};
      orderDocRef.current = null;
      busySubmitRef.current = false;
      onOrderCreated?.(orderId);
      showMainMenu();
    } catch (err) {
      busySubmitRef.current = false;
      handleFirestoreError(err, OperationType.CREATE, `orders/${ref.id}`);
      say('জমা হয়নি। ইন্টারনেট ও তথ্য যাচাই করে আবার চেষ্টা করুন।');
    }
  };

  const beginOrderFlow = (preOverride?: { product?: string; quantity?: number }) => {
    if (!user) {
      say('অর্ডার করতে আগে সাইন ইন করুন।');
      setOpen(false);
      onRequireAuth();
      return;
    }

    const pre = preOverride || draftRef.current.pre;
    const nextDraft: DraftOrder = {};
    if (pre?.product) nextDraft.product = pre.product;
    if (pre?.quantity) nextDraft.quantity = pre.quantity;
    draftRef.current = nextDraft;
    orderDocRef.current = null;
    askNextStep(nextDraft);
  };

  const openChat = (items?: Array<{ productId: string; quantity: number }>) => {
    setOpen(true);
    if (messages.length === 0) {
      say('আসসালামু আলাইকুম! Aura Shop-এ স্বাগতম। কীভাবে সাহায্য করতে পারি?');
    }
    showMainMenu();

    if (items && items.length === 1) {
      const pre = { product: items[0].productId, quantity: items[0].quantity };
      draftRef.current = { pre };
      beginOrderFlow(pre);
    } else if (items && items.length > 1) {
      say('প্রতি অর্ডারে একটি প্রোডাক্ট নেওয়া হয়। কোন প্রোডাক্টটি আগে অর্ডার করবেন?');
      const cartChips: ChipItem[] = items
        .map((item) => {
          const prod = activeProducts.find((p) => p.id === item.productId);
          if (!prod) return null;
          return {
            label: `${prod.name} (×${item.quantity})`,
            onClick: () => beginOrderFlow({ product: prod.id, quantity: item.quantity }),
          };
        })
        .filter((x): x is ChipItem => x !== null);
      if (cartChips.length > 0) {
        setChips([...cartChips, { label: 'বাতিল', onClick: showMainMenu }]);
      }
    }
  };

  // Triggered externally from Cart Checkout or Product Detail "Order via Chat"
  useEffect(() => {
    if (!triggerPayload) return;
    openChat(triggerPayload.items);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [triggerPayload?.nonce]);

  const handleSubmitText = (e: React.FormEvent) => {
    e.preventDefault();
    let val = inputValue.trim().slice(0, 300);
    setInputValue('');

    if (!step || reviewMode || ['product', 'zone', 'paymentMethod'].includes(step)) {
      return;
    }

    if (step === 'mobile') {
      val = val.replace(/[\s-]/g, '').replace(/^\+?88/, '');
      if (!/^01[3-9]\d{8}$/.test(val)) {
        say('সঠিক মোবাইল নম্বর দিন।');
        return;
      }
      setFieldValue('mobile', val);
      return;
    }

    if (step === 'quantity') {
      const num = Number(val);
      if (!(Number.isInteger(num) && num >= 1 && num <= 99)) {
        say('১ থেকে ৯৯ এর মধ্যে ইংরেজি সংখ্যা দিন।');
        return;
      }
      setFieldValue('quantity', num, String(num));
      return;
    }

    if (step === 'trx') {
      if (!/^[A-Za-z0-9]{8,20}$/.test(val)) {
        say('সঠিক TRX নম্বর দিন।');
        return;
      }
      setFieldValue('trx', val);
      return;
    }

    if (!val && step !== 'thana' && step !== 'village') {
      say('এই তথ্যটি প্রয়োজন।');
      return;
    }

    setFieldValue(step, val);
  };

  return (
    <>
      {/* Floating FAB above Bottom Nav */}
      <button
        type="button"
        onClick={() => openChat()}
        className="fixed left-3 bottom-[78px] z-30 bg-[#f68b1e] hover:bg-[#d87412] text-white rounded-full px-4 py-3 font-bold text-sm shadow-[0_6px_18px_rgba(246,139,30,0.45)] flex items-center gap-2 transition active:scale-95"
      >
        <MessageCircle className="w-4 h-4" />
        <span>সাহায্য / অর্ডার</span>
      </button>

      {/* Bottom Sheet Chat Modal */}
      {open && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-end justify-center">
          <div className="w-full max-w-[480px] h-[85dvh] bg-white rounded-t-2xl shadow-2xl flex flex-col overflow-hidden">
            <header className="bg-[#f68b1e] text-white px-4 py-3.5 flex items-center justify-between shrink-0">
              <div className="font-bold text-base">Aura Shop সহায়ক</div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close assistant"
                className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-full hover:bg-white/15"
              >
                <X className="w-5 h-5" />
              </button>
            </header>

            <div className="flex-1 overflow-y-auto p-3 space-y-2" aria-live="polite">
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex ${m.me ? 'justify-end' : 'justify-start'}`}
                >
                  <p
                    className={`whitespace-pre-line text-sm leading-relaxed px-3.5 py-2.5 rounded-xl max-w-[85%] ${
                      m.me
                        ? 'bg-[#f68b1e] text-white rounded-br-sm'
                        : 'bg-[#fff3e8] text-[#212121] rounded-bl-sm'
                    }`}
                  >
                    {m.text}
                  </p>
                </div>
              ))}
              <div ref={logEndRef} />
            </div>

            {chips.length > 0 && (
              <div className="px-3 py-2 border-t border-[#f0f0f0] flex flex-wrap gap-1.5 max-h-36 overflow-y-auto bg-[#fafaf9]">
                {chips.map((c, idx) => (
                  <button
                    key={`${c.label}-${idx}`}
                    type="button"
                    onClick={c.onClick}
                    className="border border-[#f68b1e] text-[#b85f00] bg-white hover:bg-[#fff3e8] rounded-full px-3 py-1.5 text-xs font-semibold transition"
                  >
                    {c.label}
                  </button>
                ))}
              </div>
            )}

            <form
              onSubmit={handleSubmitText}
              className="p-2.5 border-t border-[#e0e0e0] flex gap-2 bg-white pb-safe"
            >
              <input
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder="এখানে লিখুন"
                className="flex-1 border border-[#ccc] rounded-lg px-3 py-2.5 text-base focus:outline-none focus:border-[#f68b1e]"
              />
              <button
                type="submit"
                className="px-4 py-2.5 rounded-lg bg-[#f68b1e] hover:bg-[#d87412] text-white font-bold text-sm shrink-0"
              >
                পাঠান
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
};
