import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  LogOut,
  ShieldCheck,
  Trash2,
  User as UserIcon,
  Wrench,
  X,
} from 'lucide-react';
import {
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  deleteUser,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import { deleteDoc, doc } from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../lib/firebase';
import { STATUS_LABELS, STRINGS, formatDigits, formatMoney, translateAuthError } from '../lib/i18n';
import type { Language, Order } from '../types/shop';

interface AccountDrawerProps {
  open: boolean;
  user: User | null;
  isAdmin: boolean;
  completedCount: number;
  orders: Order[];
  cartCount: number;
  lang: Language;
  useBanglaDigits: boolean;
  onClose: () => void;
  onOpenAdmin: () => void;
}

export const AccountDrawer: React.FC<AccountDrawerProps> = ({
  open,
  user,
  isAdmin,
  completedCount,
  orders,
  cartCount,
  lang,
  useBanglaDigits,
  onClose,
  onOpenAdmin,
}) => {
  const t = STRINGS[lang];
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  if (!open) return null;

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!email.trim() || password.length < 6) {
      setErrorMsg(
        lang === 'bn'
          ? 'সঠিক ইমেইল ও কমপক্ষে ৬ অক্ষরের পাসওয়ার্ড দিন।'
          : 'Enter a valid email and password (min 6 characters).'
      );
      return;
    }
    setBusy(true);
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch (err) {
      setErrorMsg(translateAuthError(err instanceof Error ? err.message : String(err), lang));
    } finally {
      setBusy(false);
    }
  };

  const handleRegister = async () => {
    setErrorMsg('');
    if (!email.trim() || password.length < 6) {
      setErrorMsg(
        lang === 'bn'
          ? 'সঠিক ইমেইল ও কমপক্ষে ৬ অক্ষরের পাসওয়ার্ড দিন।'
          : 'Enter a valid email and password (min 6 characters).'
      );
      return;
    }
    setBusy(true);
    try {
      await createUserWithEmailAndPassword(auth, email.trim(), password);
    } catch (err) {
      setErrorMsg(translateAuthError(err instanceof Error ? err.message : String(err), lang));
    } finally {
      setBusy(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setErrorMsg('');
    setBusy(true);
    try {
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
    } catch (err) {
      setErrorMsg(translateAuthError(err instanceof Error ? err.message : String(err), lang));
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (!user) return;
    setErrorMsg('');
    setBusy(true);
    try {
      try {
        await deleteDoc(doc(db, 'customers', user.uid));
      } catch (fsErr) {
        handleFirestoreError(fsErr, OperationType.DELETE, `customers/${user.uid}`);
      }
      await deleteUser(user);
      setConfirmDelete(false);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('requires-recent-login')) {
        setErrorMsg(
          lang === 'bn'
            ? 'নিরাপত্তার জন্য অ্যাকাউন্ট মুছতে অনুগ্রহ করে সাইন আউট করে পুনরায় লগইন করুন।'
            : 'For security, please sign out and sign in again before deleting your account.'
        );
      } else {
        setErrorMsg(translateAuthError(msg, lang));
      }
      setConfirmDelete(false);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#f4f6f8] overflow-y-auto">
      <div className="max-w-[600px] mx-auto min-h-full bg-[#f4f6f8] pb-12">
        <div className="sticky top-0 z-10 bg-white px-4 py-3.5 border-b border-[#e0e0e0] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              aria-label="Close account screen"
              className="min-w-[40px] min-h-[40px] -ml-2 flex items-center justify-center rounded-full hover:bg-[#f4f6f8]"
            >
              <X className="w-5 h-5" />
            </button>
            <h2 className="text-lg font-bold text-[#212121]">
              {user ? t.myAccount : t.accountTitle}
            </h2>
          </div>
        </div>

        <div className="p-4 space-y-4">
          {user ? (
            <>
              {/* Profile Card */}
              <div className="bg-white rounded-lg border border-[#e0e0e0] p-5 shadow-[0_1px_3px_rgba(0,0,0,0.08)]">
                <div className="flex flex-col items-center text-center mb-4">
                  <div className="w-16 h-16 rounded-full bg-[#fff3e8] text-[#f68b1e] flex items-center justify-center mb-3">
                    <UserIcon className="w-8 h-8" />
                  </div>
                  <h3 className="text-base font-bold text-[#212121]">
                    {user.displayName || user.email?.split('@')[0] || 'Customer'}
                  </h3>
                  <p className="text-xs text-[#757575]">{user.email}</p>
                </div>

                <div className="border-t border-[#e0e0e0] pt-3 space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-[#757575]">{t.savedCartItems}</span>
                    <span className="font-bold tabular-nums">
                      {formatDigits(cartCount, useBanglaDigits)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#757575]">{t.accountStatus}</span>
                    <span className="font-semibold text-[#388e3c]">{t.activeStatus}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#757575]">{t.completedOrders}</span>
                    <span className="font-bold tabular-nums">
                      {formatDigits(completedCount, useBanglaDigits)}
                    </span>
                  </div>
                </div>

                <div
                  className={`mt-4 p-3 rounded-lg text-xs font-medium ${
                    completedCount >= 2
                      ? 'bg-[#e8f5e9] text-[#388e3c]'
                      : 'bg-[#fff3e8] text-[#d87412]'
                  }`}
                >
                  {completedCount >= 2 ? t.codUnlocked : t.codProgress}
                </div>

                {errorMsg && <p className="text-xs text-[#d32f2f] mt-3">{errorMsg}</p>}

                <div className="mt-4 space-y-2">
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenAdmin();
                      }}
                      className="w-full py-2.5 rounded-lg bg-[#fff3e8] border border-[#f68b1e] text-[#d87412] font-bold text-sm flex items-center justify-center gap-2"
                    >
                      <Wrench className="w-4 h-4" />
                      <span>{t.openAdminPanel}</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => signOut(auth)}
                    className="w-full py-2.5 rounded-lg border border-[#d32f2f] text-[#d32f2f] font-semibold text-sm flex items-center justify-center gap-2 hover:bg-[#ffebee] transition"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>{t.signOut}</span>
                  </button>
                </div>
              </div>

              {/* Order History Detail List (Future-Ready) */}
              <div className="bg-white rounded-lg border border-[#e0e0e0] p-4 shadow-[0_1px_3px_rgba(0,0,0,0.08)]">
                <h3 className="text-sm font-bold text-[#212121] mb-3">{t.orderHistory}</h3>
                {orders.length === 0 ? (
                  <p className="text-xs text-[#757575] py-4 text-center">{t.noOrdersYet}</p>
                ) : (
                  <div className="divide-y divide-[#e0e0e0]">
                    {orders.map((ord) => {
                      const isOpen = expandedOrderId === ord.orderId;
                      return (
                        <div key={ord.id || ord.orderId} className="py-2.5">
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedOrderId(isOpen ? null : ord.orderId)
                            }
                            className="w-full flex items-center justify-between text-left"
                          >
                            <div>
                              <div className="text-xs font-bold text-[#212121]">
                                {ord.orderId} · {ord.productName}
                              </div>
                              <div className="text-[11px] text-[#757575] tabular-nums">
                                {formatMoney(ord.total, useBanglaDigits)} ·{' '}
                                {STATUS_LABELS[ord.status]?.[lang] || ord.status}
                              </div>
                            </div>
                            {isOpen ? (
                              <ChevronUp className="w-4 h-4 text-[#757575]" />
                            ) : (
                              <ChevronDown className="w-4 h-4 text-[#757575]" />
                            )}
                          </button>

                          {isOpen && (
                            <div className="mt-2 pt-2 border-t border-[#f0f0f0] text-xs text-[#424242] space-y-1 tabular-nums">
                              <div>
                                {lang === 'bn' ? 'পরিমাণ:' : 'Qty:'}{' '}
                                {formatDigits(ord.quantity, useBanglaDigits)} ({ord.size || '—'})
                              </div>
                              <div>
                                {lang === 'bn' ? 'ডেলিভারি:' : 'Delivery:'}{' '}
                                {formatMoney(ord.deliveryCharge, useBanglaDigits)}
                              </div>
                              <div>
                                {lang === 'bn' ? 'পেমেন্ট:' : 'Payment:'} {ord.paymentMethod} (
                                {ord.paymentStatus})
                                {ord.trx ? ` · TRX: ${ord.trx}` : ''}
                              </div>
                              <div>
                                {lang === 'bn' ? 'ঠিকানা:' : 'Address:'} {ord.address}, {ord.district}
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Privacy & Account Deletion (Play Store Compliance) */}
              <div className="bg-white rounded-lg border border-[#e0e0e0] p-4 space-y-3">
                <a
                  href="/privacy-policy.html"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between text-sm font-medium text-[#212121] hover:text-[#f68b1e]"
                >
                  <span className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-[#f68b1e]" />
                    <span>{t.privacyPolicy}</span>
                  </span>
                  <span className="text-xs text-[#757575]">↗</span>
                </a>

                <div className="pt-2 border-t border-[#f0f0f0]">
                  {!confirmDelete ? (
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(true)}
                      className="text-xs font-semibold text-[#d32f2f] flex items-center gap-1.5 hover:underline"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{t.deleteAccount}</span>
                    </button>
                  ) : (
                    <div className="bg-[#ffebee] p-3 rounded-lg space-y-2">
                      <p className="text-xs text-[#d32f2f] font-medium">
                        {t.deleteAccountConfirm}
                      </p>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={handleDeleteAccount}
                          className="px-3 py-1.5 rounded bg-[#d32f2f] text-white text-xs font-bold"
                        >
                          {lang === 'bn' ? 'হ্যাঁ, মুছে ফেলুন' : 'Yes, Delete'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDelete(false)}
                          className="px-3 py-1.5 rounded bg-white border border-[#e0e0e0] text-xs font-semibold"
                        >
                          {lang === 'bn' ? 'বাতিল' : 'Cancel'}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </>
          ) : (
            <>
              <p className="text-sm text-[#757575]">{t.guestPrompt}</p>

              <form
                onSubmit={handleSignIn}
                className="bg-white rounded-lg border border-[#e0e0e0] p-5 shadow-[0_1px_3px_rgba(0,0,0,0.08)] space-y-3"
              >
                <h3 className="text-base font-bold text-[#212121]">{t.loginCardTitle}</h3>

                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={t.emailPlaceholder}
                  className="w-full px-3 py-3 text-sm border border-[#e0e0e0] rounded-lg focus:outline-none focus:border-[#f68b1e]"
                />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={t.passwordPlaceholder}
                  className="w-full px-3 py-3 text-sm border border-[#e0e0e0] rounded-lg focus:outline-none focus:border-[#f68b1e]"
                />

                {errorMsg && <p className="text-xs text-[#d32f2f] font-medium">{errorMsg}</p>}

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full min-h-[44px] rounded-lg bg-[#f68b1e] hover:bg-[#d87412] text-white font-bold text-sm transition"
                >
                  {t.signIn}
                </button>

                <button
                  type="button"
                  disabled={busy}
                  onClick={handleRegister}
                  className="w-full min-h-[44px] rounded-lg bg-[#212121] hover:bg-black text-white font-bold text-sm transition"
                >
                  {t.createAccount}
                </button>
              </form>

              <div className="flex items-center gap-3 text-xs text-[#757575]">
                <div className="flex-1 border-b border-[#e0e0e0]" />
                <span>{t.orContinue}</span>
                <div className="flex-1 border-b border-[#e0e0e0]" />
              </div>

              <button
                type="button"
                disabled={busy}
                onClick={handleGoogleSignIn}
                className="w-full min-h-[46px] bg-white border border-[#e0e0e0] rounded-lg font-semibold text-sm flex items-center justify-center gap-2.5 hover:bg-[#fafaf9] transition"
              >
                <svg width="20" height="20" viewBox="0 0 24 24">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  />
                </svg>
                <span>{t.googleSignIn}</span>
              </button>

              <div className="text-center pt-2">
                <a
                  href="/privacy-policy.html"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-[#757575] underline"
                >
                  {t.privacyPolicy}
                </a>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
