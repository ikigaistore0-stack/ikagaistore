import { useEffect, useMemo, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import {
  AdminTab,
  BatchSetting,
  CustomerRecord,
  InvoiceRecord,
  InvoiceStatus,
  LegacyCustomerRecord,
  ShipmentItem,
  TrackingFilterPill,
} from '../types/ikigai';
import { IkigaiLogo } from './Icons';
import { AdminCustomerTab } from './admin/AdminCustomerTab';
import { AdminInvoiceTab } from './admin/AdminInvoiceTab';
import { AdminPengaturanTab } from './admin/AdminPengaturanTab';
import { AdminRingkasanTab } from './admin/AdminRingkasanTab';
import { AdminTrackingTab } from './admin/AdminTrackingTab';
import { AdminUnclaimedTab } from './admin/AdminUnclaimedTab';

interface AdminPortalProps {
  activeTab: AdminTab;
  onChangeTab: (tab: AdminTab) => void;
  settings: BatchSetting;
  customers: CustomerRecord[];
  legacyCustomers: LegacyCustomerRecord[];
  items: ShipmentItem[];
  invoices: InvoiceRecord[];
  nextSuggestedId: string;
  onUpdateItem: (itemId: string, patch: Partial<ShipmentItem>) => void;
  onMarkItemUnclaimed: (itemId: string, reason: string) => void;
  onClaimUnclaimedItem: (itemId: string, ownerCustomerId?: string, ownerName?: string) => void;
  onRestoreUnclaimedItem: (itemId: string) => void;
  onCreateInvoice: (payload: {
    batch: number;
    customerId: string | null;
    customerName: string;
    weightKg: number;
    feeHcBox: number;
    feeWh: number;
    dp: number;
    baseItemFee: number;
    itemIds: string[];
  }) => InvoiceRecord;
  onUpdateInvoiceStatus: (invoiceId: string, status: InvoiceStatus) => void;
  onAssignLegacyId: (legacyId: string, newId: string) => void;
  onLinkLegacyId: (legacyId: string, existingCustomerId: string) => void;
  onSaveSettings: (patch: Partial<BatchSetting>) => void;
  onImportTracking: (items: ShipmentItem[], mode: 'merge' | 'replace') => void;
  onImportInvoices: (invoices: InvoiceRecord[], mode: 'merge' | 'replace') => void;
  onImportCustomers: (customers: CustomerRecord[], mode: 'merge' | 'replace') => void;
  onSwitchToCustomer: () => void;
  onShowToast: (msg: string) => void;
}

type AuthStatus = 'checking' | 'signed_out' | 'verifying' | 'authorized';

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0" aria-hidden="true">
      <path
        fill="#FFFFFF"
        d="M21.35 11.1H12v2.9h5.35c-.23 1.5-1.74 4.4-5.35 4.4-3.22 0-5.85-2.67-5.85-5.95s2.63-5.95 5.85-5.95c1.83 0 3.06.78 3.76 1.45l2.57-2.48C16.68 3.93 14.55 3 12 3 7.03 3 3 7.03 3 12s4.03 9 9 9c5.2 0 8.65-3.65 8.65-8.8 0-.59-.06-1.04-.15-1.1z"
      />
    </svg>
  );
}

export function AdminPortal({
  activeTab,
  onChangeTab,
  settings,
  customers,
  legacyCustomers,
  items,
  invoices,
  nextSuggestedId,
  onUpdateItem,
  onMarkItemUnclaimed,
  onClaimUnclaimedItem,
  onRestoreUnclaimedItem,
  onCreateInvoice,
  onUpdateInvoiceStatus,
  onAssignLegacyId,
  onLinkLegacyId,
  onSaveSettings,
  onImportTracking,
  onImportInvoices,
  onImportCustomers,
  onSwitchToCustomer,
  onShowToast,
}: AdminPortalProps) {
  const [selectedBatch, setSelectedBatch] = useState(settings.activeBatch);
  const [trackingFilter, setTrackingFilter] = useState<TrackingFilterPill>('semua');
  const [preselectedInvoiceCustomer, setPreselectedInvoiceCustomer] = useState('');

  const [session, setSession] = useState<Session | null>(null);
  const [authInitialized, setAuthInitialized] = useState(false);
  const [authStatus, setAuthStatus] = useState<AuthStatus>('checking');
  const [authError, setAuthError] = useState<string | null>(null);
  const [oauthLoading, setOauthLoading] = useState(false);
  const [logoutLoading, setLogoutLoading] = useState(false);

  // Sync auth state strictly from Supabase session (getSession + onAuthStateChange)
  useEffect(() => {
    let active = true;

    const params = new URLSearchParams(window.location.search);
    const oauthErr = params.get('error_description') || params.get('error');
    if (oauthErr) {
      setAuthError('Gagal masuk dengan Google. Silakan coba lagi.');
      window.history.replaceState(null, '', window.location.pathname + window.location.hash);
    }

    supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (!active) return;
        if (error) {
          setSession(null);
        } else {
          setSession(data.session ?? null);
        }
        setAuthInitialized(true);
      })
      .catch(() => {
        if (!active) return;
        setSession(null);
        setAuthInitialized(true);
      });

    // Keep callback synchronous to avoid Supabase auth lock deadlocks during token refresh
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!active) return;
      setSession(nextSession ?? null);
      setAuthInitialized(true);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  // Verify admin role server-side via supabase.rpc('is_admin') whenever session changes
  useEffect(() => {
    if (!authInitialized) {
      setAuthStatus('checking');
      return;
    }

    if (!session) {
      setAuthStatus('signed_out');
      return;
    }

    let cancelled = false;
    setAuthStatus('verifying');

    (async () => {
      try {
        const { data, error } = await supabase.rpc('is_admin');
        if (cancelled) return;

        if (error || data !== true) {
          await supabase.auth.signOut();
          if (cancelled) return;
          setSession(null);
          setAuthError('Email ini bukan admin');
          setAuthStatus('signed_out');
          return;
        }

        setAuthError(null);
        setAuthStatus('authorized');
        // Clean PKCE callback code query param after session exchange finishes
        if (window.location.search.includes('code=')) {
          window.history.replaceState(null, '', window.location.pathname + window.location.hash);
        }
      } catch {
        if (cancelled) return;
        await supabase.auth.signOut();
        if (cancelled) return;
        setSession(null);
        setAuthError('Email ini bukan admin');
        setAuthStatus('signed_out');
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [authInitialized, session?.user?.id]);

  const handleGoogleLogin = async () => {
    setAuthError(null);
    setOauthLoading(true);
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: window.location.origin + '/admin',
        },
      });
      if (error) {
        setAuthError('Tidak dapat membuka login Google. Silakan coba lagi.');
        setOauthLoading(false);
      }
    } catch {
      setAuthError('Tidak dapat membuka login Google. Silakan coba lagi.');
      setOauthLoading(false);
    }
  };

  const handleLogout = async () => {
    setLogoutLoading(true);
    try {
      await supabase.auth.signOut();
      setSession(null);
      setAuthError(null);
      setAuthStatus('signed_out');
    } finally {
      setLogoutLoading(false);
    }
  };

  const unclaimedCount = useMemo(() => items.filter((i) => i.isUnclaimed).length, [items]);

  const availableBatches = useMemo(() => {
    const set = new Set<number>([settings.activeBatch, 25, 24, 23]);
    items.forEach((i) => set.add(i.batch));
    invoices.forEach((i) => set.add(i.batch));
    return Array.from(set).sort((a, b) => b - a);
  }, [settings.activeBatch, items, invoices]);

  const tabs: { id: AdminTab; label: string }[] = [
    { id: 'ringkasan', label: 'Ringkasan' },
    { id: 'tracking', label: 'Tracking' },
    { id: 'invoice', label: 'Invoice' },
    { id: 'customer', label: 'Customer' },
    { id: 'unclaimed', label: `Unclaimed (${unclaimedCount})` },
    { id: 'pengaturan', label: 'Pengaturan' },
  ];

  const handleRefresh = (sectionName: string) => {
    onShowToast(`Data ${sectionName} berhasil dimuat ulang.`);
  };

  const isAuthorized = authStatus === 'authorized' && !!session;

  return (
    <div className="min-h-screen bg-admin-blush pb-16">
      <div className="max-w-[960px] mx-auto px-4 sm:px-6 pt-5 space-y-4">
        {/* Top Hero Verification Card */}
        <header className="card-admin overflow-hidden">
          <div className="h-1.5 bg-[#E80F7D]" />
          <div className="px-6 py-7 text-center space-y-2.5">
            <div className="flex justify-center">
              <IkigaiLogo size="lg" />
            </div>
            <h1 className="font-display text-[26px] sm:text-[28px] font-bold tracking-tight text-[#1B3B73] uppercase">
              ADMIN PORTAL
            </h1>
            <p className="text-[14px] text-[#64748B] leading-relaxed">
              Welcome to IKIGAI Admin Portal.
              <br />
              Silakan masuk menggunakan akun Google.
            </p>
            {isAuthorized && (
              <p className="text-[13px] font-medium text-[#526071] pt-1">
                Akses admin berhasil diverifikasi.
              </p>
            )}
          </div>
        </header>

        {authStatus === 'checking' || authStatus === 'verifying' ? (
          <section className="card-admin p-8 max-w-md mx-auto text-center space-y-3">
            <div
              className="w-7 h-7 mx-auto rounded-full border-2 border-[#FCEAF0] border-t-[#E80F7D] animate-spin"
              aria-hidden="true"
            />
            <p className="text-[14px] font-semibold text-[#1B3B73]">
              {authStatus === 'verifying'
                ? 'Memverifikasi akses admin...'
                : 'Memeriksa sesi login...'}
            </p>
          </section>
        ) : !isAuthorized ? (
          <section className="card-admin p-7 max-w-md mx-auto text-center space-y-4">
            <h2 className="font-display text-[20px] font-bold text-[#1B3B73]">Masuk Admin IKIGAI</h2>
            <p className="text-[13.5px] text-[#64748B]">
              Masuk dengan akun Google admin terdaftar untuk membuka Ringkasan, Tracking, Invoice, dan Pengaturan.
            </p>

            {authError && (
              <div
                role="alert"
                className="rounded-xl bg-[#FEE4E2] border border-[#FECDCA] px-4 py-3 text-[13.5px] font-semibold text-[#B42318]"
              >
                {authError}
              </div>
            )}

            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={oauthLoading}
              className="w-full h-12 rounded-2xl text-[14.5px] font-bold btn-pink-primary inline-flex items-center justify-center gap-2.5 disabled:opacity-65"
            >
              <GoogleMark />
              <span>{oauthLoading ? 'Mengalihkan ke Google...' : 'Masuk dengan Google'}</span>
            </button>

            <div className="pt-1">
              <a
                href="#/"
                onClick={(e) => {
                  e.preventDefault();
                  onSwitchToCustomer();
                }}
                className="text-[13px] font-semibold text-[#64748B] hover:text-[#1B3B73] underline underline-offset-4"
              >
                Kembali ke Customer Portal
              </a>
            </div>
          </section>
        ) : (
          <>
            {/* Akun Admin Card */}
            <section className="card-admin px-5 sm:px-7 py-5 flex items-center justify-between gap-4">
              <div className="min-w-0">
                <div className="text-[14px] font-extrabold uppercase tracking-wide text-[#1B3B73]">
                  AKUN ADMIN
                </div>
                <div className="text-[14px] text-[#64748B] truncate mt-0.5">
                  {session.user.email}
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href="#/"
                  onClick={(e) => {
                    e.preventDefault();
                    onSwitchToCustomer();
                  }}
                  className="h-10 px-4 rounded-2xl border border-[#F0D5DF] bg-white text-[13px] font-semibold text-[#64748B] hover:text-[#1B3B73] hover:border-[#E80F7D] inline-flex items-center transition-colors whitespace-nowrap"
                >
                  Customer Portal
                </a>
                <button
                  type="button"
                  onClick={handleLogout}
                  disabled={logoutLoading}
                  className="h-10 px-5 rounded-2xl border border-[#F0D5DF] bg-white text-[13.5px] font-bold text-[#1B3B73] hover:border-[#E80F7D] transition-colors whitespace-nowrap disabled:opacity-60"
                >
                  {logoutLoading ? 'Keluar...' : 'Logout'}
                </button>
              </div>
            </section>

            {/* Admin Nav Tabs Card */}
            <nav
              aria-label="Navigasi Admin Portal"
              className="card-admin px-4 py-3 flex flex-wrap items-center gap-2"
            >
              {tabs.map((tab) => {
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      if (tab.id !== 'invoice') setPreselectedInvoiceCustomer('');
                      onChangeTab(tab.id);
                    }}
                    className={`h-10 px-5 rounded-2xl text-[13.5px] font-bold whitespace-nowrap shrink-0 transition-all tabular-nums ${
                      isActive
                        ? 'bg-[#E80F7D] text-white shadow-[0_4px_12px_rgba(232,15,125,0.26)]'
                        : 'bg-white border border-[#F0D5DF] text-[#1B3B73] hover:border-[#E80F7D]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </nav>

            {/* Active Admin Tab View */}
            <main className="pt-1">
              {activeTab === 'ringkasan' && (
                <AdminRingkasanTab
                  selectedBatch={selectedBatch}
                  onChangeBatch={setSelectedBatch}
                  items={items}
                  invoices={invoices}
                  availableBatches={availableBatches}
                  onRefresh={() => handleRefresh('Ringkasan')}
                  onOpenTrackingFilter={(filter) => {
                    setTrackingFilter(filter);
                    onChangeTab('tracking');
                  }}
                  onNavigateTab={onChangeTab}
                />
              )}

              {activeTab === 'tracking' && (
                <AdminTrackingTab
                  selectedBatch={selectedBatch}
                  onChangeBatch={setSelectedBatch}
                  availableBatches={availableBatches}
                  activeFilter={trackingFilter}
                  onChangeFilter={setTrackingFilter}
                  items={items}
                  invoices={invoices}
                  onRefresh={() => handleRefresh('Tracking')}
                  onUpdateItem={onUpdateItem}
                  onMarkUnclaimed={onMarkItemUnclaimed}
                  onCreateInvoiceShortcut={(batch, customerName) => {
                    setSelectedBatch(batch);
                    setPreselectedInvoiceCustomer(customerName);
                    onChangeTab('invoice');
                  }}
                />
              )}

              {activeTab === 'invoice' && (
                <AdminInvoiceTab
                  selectedBatch={selectedBatch}
                  onChangeBatch={setSelectedBatch}
                  availableBatches={availableBatches}
                  items={items}
                  invoices={invoices}
                  settings={settings}
                  preselectedCustomer={preselectedInvoiceCustomer}
                  onCreateInvoice={onCreateInvoice}
                  onUpdateInvoiceStatus={onUpdateInvoiceStatus}
                  onRefresh={() => handleRefresh('Invoice')}
                />
              )}

              {activeTab === 'customer' && (
                <AdminCustomerTab
                  legacyCustomers={legacyCustomers}
                  customers={customers}
                  nextSuggestedId={nextSuggestedId}
                  onAssignId={onAssignLegacyId}
                  onLinkId={onLinkLegacyId}
                  onRefresh={() => handleRefresh('Customer')}
                />
              )}

              {activeTab === 'unclaimed' && (
                <AdminUnclaimedTab
                  items={items}
                  customers={customers}
                  onClaimItem={onClaimUnclaimedItem}
                  onRestoreItem={onRestoreUnclaimedItem}
                />
              )}

              {activeTab === 'pengaturan' && (
                <AdminPengaturanTab
                  settings={settings}
                  items={items}
                  invoices={invoices}
                  customers={customers}
                  onSaveSettings={onSaveSettings}
                  onImportTracking={onImportTracking}
                  onImportInvoices={onImportInvoices}
                  onImportCustomers={onImportCustomers}
                  onNotify={onShowToast}
                />
              )}
            </main>
          </>
        )}

        {/* Quiet Footer */}
        <footer className="pt-8 text-center text-[11.5px] font-medium tracking-wider text-[#9A90A0] uppercase">
          IKIGAI INTERNAL MANAGEMENT SYSTEM
        </footer>
      </div>
    </div>
  );
}
