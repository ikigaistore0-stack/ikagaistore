import { CustomerRecord, CustomerTab, InvoiceRecord, ProofPhoto, ServiceType, ShipmentItem } from '../types/ikigai';
import { GoldSparkle, IkigaiLogo } from './Icons';
import { DaftarIdTab } from './customer/DaftarIdTab';
import { SubmitFormTab } from './customer/SubmitFormTab';
import { TrackingTab } from './customer/TrackingTab';
import { UnclaimedTab } from './customer/UnclaimedTab';

interface CustomerPortalProps {
  activeTab: CustomerTab;
  onChangeTab: (tab: CustomerTab) => void;
  items: ShipmentItem[];
  invoices: InvoiceRecord[];
  activeBatch: number;
  onRegisterCustomer: (payload: {
    username: string;
    whatsapp: string;
    prefix?: string;
    isReturning: boolean;
  }) => CustomerRecord;
  onSubmitOrder: (payload: {
    service: ServiceType;
    customerId: string;
    username?: string;
    shipDate?: string;
    itemName: string;
    qty: string;
    resi: string;
    notes?: string;
    proofPhotos?: ProofPhoto[];
    batch?: number;
  }) => ShipmentItem;
  onClaimRequest: (itemId: string, name: string, contact: string) => void;
  onSwitchToAdmin: () => void;
}

const CUSTOMER_TABS: { id: CustomerTab; label: string }[] = [
  { id: 'tracking', label: 'TRACKING' },
  { id: 'unclaimed', label: 'UNCLAIMED' },
  { id: 'daftar', label: 'DAFTAR ID' },
  { id: 'submit', label: 'SUBMIT FORM' },
];

export function CustomerPortal({
  activeTab,
  onChangeTab,
  items,
  invoices,
  activeBatch,
  onRegisterCustomer,
  onSubmitOrder,
  onClaimRequest,
  onSwitchToAdmin,
}: CustomerPortalProps) {
  return (
    <div className="min-h-screen bg-customer-dots pb-14">
      <div className="max-w-[920px] mx-auto px-4 sm:px-6 pt-6 space-y-5">
        {/* Top Dashed Header Card */}
        <header className="relative rounded-[26px] bg-white border-[1.8px] border-dashed border-[#DFD8E8] px-5 sm:px-7 py-3.5 shadow-[0_6px_22px_rgba(27,59,115,0.035)] flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => onChangeTab('tracking')}
            className="flex items-center gap-2 focus:outline-none whitespace-nowrap shrink-0"
            aria-label="IKIGAI Home"
          >
            <IkigaiLogo size="md" />
          </button>

          <span className="px-4 py-1.5 rounded-full bg-[#C5F084] text-[#2B5312] text-[11.5px] font-extrabold tracking-wide uppercase whitespace-nowrap shrink-0 shadow-[0_2px_0_rgba(43,83,18,0.12)] select-none">
            CUSTOMER PORTAL
          </span>

          <div className="absolute -top-3.5 -right-2.5 pointer-events-none">
            <GoldSparkle className="w-7 h-7" />
          </div>
        </header>

        {/* Pill Tab Bar */}
        <nav
          aria-label="Navigasi Customer Portal"
          className="flex flex-wrap items-center gap-2.5 pb-4 border-b border-[#F2E3E8]"
        >
          {CUSTOMER_TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onChangeTab(tab.id)}
                className={`h-10 px-5 rounded-full text-[12px] font-extrabold tracking-wide uppercase whitespace-nowrap shrink-0 transition-all ${
                  isActive
                    ? 'bg-[#E80F7D] text-white shadow-[0_4px_12px_rgba(232,15,125,0.28)]'
                    : 'bg-white border border-[#EBCAD6] text-[#1B3B73] hover:border-[#E80F7D]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </nav>

        {/* Active Tab View */}
        <main className="pt-2">
          {activeTab === 'tracking' && (
            <TrackingTab items={items} invoices={invoices} onNavigateTab={onChangeTab} />
          )}
          {activeTab === 'unclaimed' && (
            <UnclaimedTab items={items} onClaimRequest={onClaimRequest} />
          )}
          {activeTab === 'daftar' && (
            <DaftarIdTab onRegister={onRegisterCustomer} onNavigateTab={onChangeTab} />
          )}
          {activeTab === 'submit' && (
            <SubmitFormTab
              activeBatch={activeBatch}
              onSubmitOrder={onSubmitOrder}
              onNavigateTab={onChangeTab}
            />
          )}
        </main>

        {/* Quiet Footer */}
        <footer className="pt-8 text-center text-[12px] text-[#94A3B8] flex items-center justify-center gap-2">
          <span>IKIGAI JASTIP · Customer Portal</span>
          <span aria-hidden="true">·</span>
          <a
            href="#/admin"
            onClick={(e) => {
              e.preventDefault();
              onSwitchToAdmin();
            }}
            className="hover:text-[#E80F7D] underline-offset-4 hover:underline transition-colors"
          >
            Admin
          </a>
        </footer>
      </div>
    </div>
  );
}
