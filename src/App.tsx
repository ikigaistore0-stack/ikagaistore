import { useEffect, useState } from 'react';
import { Check } from 'lucide-react';
import { AdminPortal } from './components/AdminPortal';
import { CustomerPortal } from './components/CustomerPortal';
import { useIkigaiStore } from './store/useIkigaiStore';
import { AdminTab, CustomerTab, PortalMode } from './types/ikigai';

function detectInitialPortal(): PortalMode {
  if (typeof window === 'undefined') return 'customer';
  const path = window.location.pathname.toLowerCase();
  const hash = window.location.hash.toLowerCase();
  if (path === '/admin' || path.startsWith('/admin/') || hash === '#/admin' || hash.startsWith('#/admin/')) {
    return 'admin';
  }
  return 'customer';
}

export default function App() {
  const {
    state,
    registerCustomerId,
    submitOrder,
    updateItem,
    markItemUnclaimed,
    claimUnclaimedItem,
    restoreUnclaimedItem,
    createInvoice,
    updateInvoiceStatus,
    assignLegacyCustomerId,
    linkLegacyCustomerId,
    saveSettings,
    setAdminSignedIn,
    importTrackingItems,
    importInvoices,
    importCustomers,
    getNextLegacyId,
  } = useIkigaiStore();

  const [portalMode, setPortalMode] = useState<PortalMode>(detectInitialPortal);
  const [customerTab, setCustomerTab] = useState<CustomerTab>('tracking');
  const [adminTab, setAdminTab] = useState<AdminTab>('ringkasan');
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const syncFromUrl = () => {
      setPortalMode(detectInitialPortal());
    };
    window.addEventListener('hashchange', syncFromUrl);
    window.addEventListener('popstate', syncFromUrl);
    return () => {
      window.removeEventListener('hashchange', syncFromUrl);
      window.removeEventListener('popstate', syncFromUrl);
    };
  }, []);

  useEffect(() => {
    document.title =
      portalMode === 'admin'
        ? 'IKIGAI | Admin Portal'
        : 'IKIGAI Tracking — Customer Portal';
  }, [portalMode]);

  const navigatePortal = (mode: PortalMode) => {
    const nextHash = mode === 'admin' ? '#/admin' : '#/';
    if (window.location.hash !== nextHash) {
      window.location.hash = nextHash;
    }
    setPortalMode(mode);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const showToast = (message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 2600);
  };

  return (
    <div className="min-h-screen flex flex-col">
      <div className="flex-1">
        {portalMode === 'customer' ? (
          <CustomerPortal
            activeTab={customerTab}
            onChangeTab={setCustomerTab}
            items={state.items}
            invoices={state.invoices}
            activeBatch={state.settings.activeBatch}
            onRegisterCustomer={(payload) => {
              const rec = registerCustomerId(payload);
              showToast(`Customer ID ${rec.id} berhasil terdaftar!`);
              return rec;
            }}
            onSubmitOrder={(payload) => {
              const item = submitOrder(payload);
              showToast(`Order "${item.itemName}" masuk ke Batch ${item.batch}.`);
              return item;
            }}
            onClaimRequest={(itemId, name, contact) => {
              const target = state.items.find((i) => i.id === itemId);
              if (target) {
                updateItem(itemId, {
                  notes: `${target.notes || target.service} | Klaim diajukan: ${name} (${contact})`,
                });
              }
              showToast('Pengajuan klaim diterima & dicatat untuk admin.');
            }}
            onSwitchToAdmin={() => navigatePortal('admin')}
          />
        ) : (
          <AdminPortal
            activeTab={adminTab}
            onChangeTab={setAdminTab}
            settings={state.settings}
            customers={state.customers}
            legacyCustomers={state.legacyCustomers}
            items={state.items}
            invoices={state.invoices}
            adminSignedIn={state.adminSignedIn}
            adminEmail={state.adminEmail}
            nextSuggestedId={getNextLegacyId()}
            onSetAdminSignedIn={setAdminSignedIn}
            onUpdateItem={(itemId, patch) => {
              updateItem(itemId, patch);
              showToast('Status barang diperbarui.');
            }}
            onMarkItemUnclaimed={(itemId, reason) => {
              markItemUnclaimed(itemId, reason);
              showToast('Barang dipindahkan ke daftar Unclaimed.');
            }}
            onClaimUnclaimedItem={(itemId, ownerCustomerId, ownerName) => {
              claimUnclaimedItem(itemId, ownerCustomerId, ownerName);
              showToast('Barang berhasil ditandai Claimed.');
            }}
            onRestoreUnclaimedItem={(itemId) => {
              restoreUnclaimedItem(itemId);
              showToast('Barang dikembalikan ke daftar Tracking aktif.');
            }}
            onCreateInvoice={createInvoice}
            onUpdateInvoiceStatus={(invId, status) => {
              updateInvoiceStatus(invId, status);
              showToast(`Invoice ${invId} diubah menjadi ${status}.`);
            }}
            onAssignLegacyId={assignLegacyCustomerId}
            onLinkLegacyId={linkLegacyCustomerId}
            onSaveSettings={(patch) => {
              saveSettings(patch);
              showToast('Pengaturan batch berhasil disimpan.');
            }}
            onImportTracking={importTrackingItems}
            onImportInvoices={importInvoices}
            onImportCustomers={importCustomers}
            onSwitchToCustomer={() => navigatePortal('customer')}
            onShowToast={showToast}
          />
        )}
      </div>

      {/* Transient Toast Feedback */}
      {toast && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 px-5 py-2.5 rounded-full bg-[#1B3B73] text-white text-[13px] font-semibold shadow-lg flex items-center gap-2 animate-modal-in whitespace-nowrap">
          <Check className="w-4 h-4 text-[#C5F084] shrink-0" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
