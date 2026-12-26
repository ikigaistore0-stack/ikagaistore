import { useMemo, useState } from 'react';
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
  adminSignedIn: boolean;
  adminEmail: string;
  nextSuggestedId: string;
  onSetAdminSignedIn: (signedIn: boolean, email?: string) => void;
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

export function AdminPortal({
  activeTab,
  onChangeTab,
  settings,
  customers,
  legacyCustomers,
  items,
  invoices,
  adminSignedIn,
  adminEmail,
  nextSuggestedId,
  onSetAdminSignedIn,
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
  const [loginEmailInput, setLoginEmailInput] = useState(adminEmail);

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
            {adminSignedIn && (
              <p className="text-[13px] font-medium text-[#526071] pt-1">
                Akses admin berhasil diverifikasi.
              </p>
            )}
          </div>
        </header>

        {!adminSignedIn ? (
          <section className="card-admin p-7 max-w-md mx-auto text-center space-y-4">
            <h2 className="font-display text-[20px] font-bold text-[#1B3B73]">Masuk Admin IKIGAI</h2>
            <p className="text-[13.5px] text-[#64748B]">
              Masukkan email admin terdaftar untuk membuka Ringkasan, Tracking, Invoice, dan Pengaturan.
            </p>
            <input
              type="email"
              value={loginEmailInput}
              onChange={(e) => setLoginEmailInput(e.target.value)}
              className="w-full h-11 rounded-xl border border-[#EBCAD6] px-4 text-[14px] text-[#1B3B73]"
              placeholder="ikigaistore0@gmail.com"
            />
            <button
              type="button"
              onClick={() => onSetAdminSignedIn(true, loginEmailInput.trim() || 'ikigaistore0@gmail.com')}
              className="w-full h-12 rounded-2xl text-[14.5px] font-bold btn-pink-primary"
            >
              Masuk dengan Akun Admin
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
                <div className="text-[14px] text-[#64748B] truncate mt-0.5">{adminEmail}</div>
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
                  onClick={() => onSetAdminSignedIn(false)}
                  className="h-10 px-5 rounded-2xl border border-[#F0D5DF] bg-white text-[13.5px] font-bold text-[#1B3B73] hover:border-[#E80F7D] transition-colors whitespace-nowrap"
                >
                  Logout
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
