export type PortalMode = 'customer' | 'admin';

export type CustomerTab = 'tracking' | 'unclaimed' | 'daftar' | 'submit';

export type AdminTab = 'ringkasan' | 'tracking' | 'invoice' | 'customer' | 'unclaimed' | 'pengaturan';

export type ServiceType = 'HC BKK-JKT' | 'F2F' | 'Sharing Bagasi' | 'WH Thai';

export type InvoiceStatus = 'LUNAS' | 'BELUM LUNAS' | 'BATAL';

export type TrackingFilterPill =
  | 'semua'
  | 'belum_arrived'
  | 'perlu_packing'
  | 'siap_invoice'
  | 'belum_lunas';

export interface BatchSetting {
  activeBatch: number;
  etaIna: string;
  startShipping: string;
  bankName: string;
  accountNumber: string;
  accountHolder: string;
  brandName: string;
  lastSyncedAt: string;
}

export interface CustomerRecord {
  id: string;
  name: string;
  username: string;
  whatsapp: string;
  isReturning: boolean;
  createdAt: string;
}

export interface LegacyCustomerRecord {
  id: string;
  trackingName: string;
  itemCount: number;
  batches: number[];
  contact: string;
}

export interface ProofPhoto {
  id: string;
  name: string;
  dataUrl: string;
}

export interface ShipmentItem {
  id: string;
  batch: number;
  service: ServiceType;
  customerId: string | null;
  customerName: string;
  itemName: string;
  qty: string;
  resi: string;
  date: string; // DD/MM/YYYY
  isoDate: string; // YYYY-MM-DD for range filtering
  shipDate?: string; // Tanggal kirim barang (DD/MM/YYYY)
  arrivedWhThai: boolean;
  arrivedIndo: boolean;
  packingChecked: boolean;
  siapShipping: boolean;
  isUnclaimed: boolean;
  unclaimedMarkedDate?: string; // e.g., "24 Des 2026"
  claimDeadlineDate?: string; // e.g., "23 Jan 2027"
  claimDaysLeft?: number | null;
  unclaimedReason?: string;
  originalUsername?: string;
  originalCustomerId?: string;
  notes?: string;
  photoUrl?: string;
  photoLabel?: string;
  proofLinkLabel?: string;
  proofLinkUrl?: string;
  proofPhotos?: ProofPhoto[];
}

export interface InvoiceRecord {
  id: string; // INV-B25-003
  batch: number;
  customerId: string | null;
  customerName: string;
  weightKg: number;
  feeHcBox: number;
  feeWh: number;
  dp: number;
  baseItemFee: number;
  total: number;
  pic: string;
  status: InvoiceStatus;
  createdAt: string;
  itemIds: string[];
  notes?: string;
}

export interface IkigaiState {
  settings: BatchSetting;
  customers: CustomerRecord[];
  legacyCustomers: LegacyCustomerRecord[];
  items: ShipmentItem[];
  invoices: InvoiceRecord[];
  adminSignedIn: boolean;
  adminEmail: string;
}
