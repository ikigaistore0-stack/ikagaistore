import {
  CustomerRecord,
  InvoiceRecord,
  InvoiceStatus,
  ServiceType,
  ShipmentItem,
} from '../types/ikigai';

export type CsvDatasetType = 'all' | 'tracking' | 'invoices' | 'customers';

function todaySlug(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function escapeCsvCell(value: unknown): string {
  const s = value === null || value === undefined ? '' : String(value);
  if (/[",\r\n]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function downloadCsv(filename: string, headers: string[], rows: unknown[][]): void {
  const lines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((row) => row.map(escapeCsvCell).join(',')),
  ];
  // UTF-8 BOM ensures Excel and Google Sheets render characters properly
  const csvContent = '\uFEFF' + lines.join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function parseCsvText(text: string): { headers: string[]; rows: Record<string, string>[] } {
  const cleaned = text.replace(/^\uFEFF/, '');
  const rawRows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < cleaned.length; i += 1) {
    const ch = cleaned[i];
    const next = cleaned[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field.trim());
      field = '';
    } else if (ch === '\r' && next === '\n') {
      row.push(field.trim());
      rawRows.push(row);
      row = [];
      field = '';
      i += 1;
    } else if (ch === '\n' || ch === '\r') {
      row.push(field.trim());
      rawRows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field.trim());
    rawRows.push(row);
  }

  const nonEmpty = rawRows.filter((r) => r.some((cell) => cell !== ''));
  if (nonEmpty.length === 0) return { headers: [], rows: [] };

  const headers = nonEmpty[0].map((h) => h.trim().toLowerCase());
  const rows = nonEmpty.slice(1).map((cells) => {
    const obj: Record<string, string> = {};
    headers.forEach((h, idx) => {
      obj[h] = cells[idx] ?? '';
    });
    return obj;
  });

  return { headers, rows };
}

function toBool(val?: string): boolean {
  if (!val) return false;
  const v = val.trim().toLowerCase();
  return v === 'true' || v === '1' || v === 'ya' || v === 'yes' || v === 'sudah' || v === 'y';
}

function normalizeService(val?: string): ServiceType {
  const v = (val || '').trim().toLowerCase();
  if (v.includes('hc') || v.includes('bkk')) return 'HC BKK-JKT';
  if (v.includes('sharing') || v.includes('bagasi')) return 'Sharing Bagasi';
  if (v.includes('wh')) return 'WH Thai';
  return 'F2F';
}

function normalizeInvoiceStatus(val?: string): InvoiceStatus {
  const v = (val || '').trim().toUpperCase();
  if (v === 'LUNAS') return 'LUNAS';
  if (v === 'BATAL') return 'BATAL';
  return 'BELUM LUNAS';
}

function displayDateToIso(dateStr: string): string {
  const m = dateStr.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (m) return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr;
  return todaySlug();
}

function isoToDisplayDate(dateStr: string): string {
  const m = dateStr.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (m) return `${m[3]}/${m[2]}/${m[1]}`;
  return dateStr || todaySlug().split('-').reverse().join('/');
}

/* ==================== EXPORTERS ==================== */

export const TRACKING_HEADERS = [
  'id',
  'batch',
  'service',
  'customer_id',
  'customer_name',
  'item_name',
  'qty',
  'resi',
  'ship_date',
  'arrived_wh_thai',
  'arrived_indo',
  'packing_checked',
  'siap_shipping',
  'is_unclaimed',
  'claim_deadline',
  'notes',
];

export const INVOICE_HEADERS = [
  'id',
  'batch',
  'customer_id',
  'customer_name',
  'weight_kg',
  'fee_hc_box',
  'fee_wh',
  'dp',
  'base_item_fee',
  'total',
  'pic',
  'status',
  'created_at',
];

export const CUSTOMER_HEADERS = [
  'id',
  'name',
  'username',
  'whatsapp',
  'is_returning',
  'created_at',
];

export function exportTrackingCsv(items: ShipmentItem[], filenamePrefix = 'ikigai-tracking'): void {
  const rows = items.map((item) => [
    item.id,
    item.batch,
    item.service,
    item.customerId || '',
    item.customerName,
    item.itemName,
    item.qty,
    item.resi,
    item.shipDate || item.date,
    item.arrivedWhThai ? 'Ya' : 'Tidak',
    item.arrivedIndo ? 'Ya' : 'Tidak',
    item.packingChecked ? 'Ya' : 'Tidak',
    item.siapShipping ? 'Ya' : 'Tidak',
    item.isUnclaimed ? 'Ya' : 'Tidak',
    item.claimDeadlineDate || '',
    item.notes || '',
  ]);
  downloadCsv(`${filenamePrefix}-${todaySlug()}.csv`, TRACKING_HEADERS, rows);
}

export function exportInvoicesCsv(invoices: InvoiceRecord[]): void {
  const rows = invoices.map((inv) => [
    inv.id,
    inv.batch,
    inv.customerId || '',
    inv.customerName,
    inv.weightKg,
    inv.feeHcBox,
    inv.feeWh,
    inv.dp,
    inv.baseItemFee,
    inv.total,
    inv.pic,
    inv.status,
    inv.createdAt,
  ]);
  downloadCsv(`ikigai-invoice-${todaySlug()}.csv`, INVOICE_HEADERS, rows);
}

export function exportCustomersCsv(customers: CustomerRecord[]): void {
  const rows = customers.map((c) => [
    c.id,
    c.name,
    c.username,
    c.whatsapp,
    c.isReturning ? 'Ya' : 'Tidak',
    c.createdAt,
  ]);
  downloadCsv(`ikigai-customer-${todaySlug()}.csv`, CUSTOMER_HEADERS, rows);
}

export const UNIFIED_HEADERS = [
  'dataset',
  'id',
  'batch',
  'service',
  'customer_id',
  'customer_name',
  'username',
  'whatsapp',
  'is_returning',
  'item_name',
  'qty',
  'resi',
  'ship_date',
  'arrived_wh_thai',
  'arrived_indo',
  'packing_checked',
  'siap_shipping',
  'is_unclaimed',
  'claim_deadline',
  'weight_kg',
  'fee_hc_box',
  'fee_wh',
  'dp',
  'base_item_fee',
  'total',
  'pic',
  'status',
  'created_at',
  'notes',
];

export function exportAllDataCsv(data: {
  items: ShipmentItem[];
  invoices: InvoiceRecord[];
  customers: CustomerRecord[];
}): void {
  const rows: unknown[][] = [];

  for (const item of data.items) {
    rows.push([
      item.isUnclaimed ? 'unclaimed' : 'tracking',
      item.id,
      item.batch,
      item.service,
      item.customerId || '',
      item.customerName,
      '',
      '',
      '',
      item.itemName,
      item.qty,
      item.resi,
      item.shipDate || item.date,
      item.arrivedWhThai ? 'Ya' : 'Tidak',
      item.arrivedIndo ? 'Ya' : 'Tidak',
      item.packingChecked ? 'Ya' : 'Tidak',
      item.siapShipping ? 'Ya' : 'Tidak',
      item.isUnclaimed ? 'Ya' : 'Tidak',
      item.claimDeadlineDate || '',
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      item.date,
      item.notes || '',
    ]);
  }

  for (const inv of data.invoices) {
    rows.push([
      'invoice',
      inv.id,
      inv.batch,
      '',
      inv.customerId || '',
      inv.customerName,
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      inv.weightKg,
      inv.feeHcBox,
      inv.feeWh,
      inv.dp,
      inv.baseItemFee,
      inv.total,
      inv.pic,
      inv.status,
      inv.createdAt,
      inv.notes || '',
    ]);
  }

  for (const c of data.customers) {
    rows.push([
      'customer',
      c.id,
      '',
      '',
      c.id,
      c.name,
      c.username,
      c.whatsapp,
      c.isReturning ? 'Ya' : 'Tidak',
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      c.createdAt,
      '',
    ]);
  }

  downloadCsv(`ikigai-semua-data-${todaySlug()}.csv`, UNIFIED_HEADERS, rows);
}

export function downloadCsvTemplate(type: CsvDatasetType): void {
  if (type === 'all') {
    downloadCsv('template-semua-data-ikigai.csv', UNIFIED_HEADERS, [
      ['tracking', '', '25', 'HC BKK-JKT', 'CACA3171', 'Han Caca', '', '', '', 'Gentlewoman Tote Bag', '1', 'TH250999888A', '26/12/2026', 'Ya', 'Tidak', 'Tidak', 'Tidak', 'Tidak', '', '', '', '', '', '', '', '', '', '26/12/2026', 'Packing bubble wrap'],
      ['invoice', 'INV-B25-010', '25', '', 'CACA3171', 'Han Caca', '', '', '', '', '', '', '', '', '', '', '', '', '', '1.2', '10000', '15000', '0', '180000', '205000', 'Owner', 'BELUM LUNAS', '26 Des 2026', ''],
      ['customer', 'IKG0001', '', '', 'IKG0001', 'Nama Customer', '@username', '081234567890', 'Ya', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '26 Des 2026', ''],
    ]);
  } else if (type === 'tracking') {
    downloadCsv('template-tracking-ikigai.csv', TRACKING_HEADERS, [
      [
        '',
        '25',
        'HC BKK-JKT',
        'CACA3171',
        'Han Caca',
        'Gentlewoman Tote Bag',
        '1',
        'TH250999888A',
        '26/12/2026',
        'Ya',
        'Tidak',
        'Tidak',
        'Tidak',
        'Tidak',
        '',
        'Packing bubble wrap',
      ],
    ]);
  } else if (type === 'invoices') {
    downloadCsv('template-invoice-ikigai.csv', INVOICE_HEADERS, [
      [
        'INV-B25-010',
        '25',
        'CACA3171',
        'Han Caca',
        '1.2',
        '10000',
        '15000',
        '0',
        '180000',
        '205000',
        'Owner',
        'BELUM LUNAS',
        '26 Des 2026',
      ],
    ]);
  } else {
    downloadCsv('template-customer-ikigai.csv', CUSTOMER_HEADERS, [
      ['IKG0001', 'Nama Customer', '@username', '081234567890', 'Ya', '26 Des 2026'],
    ]);
  }
}

/* ==================== PARSERS ==================== */

export function mapRowsToTrackingItems(
  rows: Record<string, string>[],
  fallbackBatch: number
): ShipmentItem[] {
  return rows
    .filter((r) => (r.item_name || r.nama_barang || '').trim().length > 0)
    .map((r, idx) => {
      const rawDate = r.ship_date || r.tanggal || r.date || '';
      const isoDate = displayDateToIso(rawDate);
      const displayDate = isoToDisplayDate(isoDate);
      const isUnclaimed = toBool(r.is_unclaimed || r.unclaimed);
      const rawId = (r.id || '').trim();
      return {
        id: rawId || `imp-${Date.now()}-${idx}`,
        batch: parseInt(r.batch || String(fallbackBatch), 10) || fallbackBatch,
        service: normalizeService(r.service),
        customerId: (r.customer_id || '').trim().toUpperCase() || null,
        customerName: (r.customer_name || r.nama || '').trim() || (isUnclaimed ? 'NOT FOUND' : 'Customer'),
        itemName: (r.item_name || r.nama_barang || '').trim(),
        qty: (r.qty || r.jumlah || '1').trim(),
        resi: (r.resi || r.nomor_resi || '-').trim(),
        date: displayDate,
        isoDate,
        shipDate: displayDate,
        arrivedWhThai: toBool(r.arrived_wh_thai || r.wh_thai),
        arrivedIndo: toBool(r.arrived_indo),
        packingChecked: toBool(r.packing_checked || r.packing),
        siapShipping: toBool(r.siap_shipping),
        isUnclaimed,
        claimDeadlineDate: (r.claim_deadline || r.batas_klaim || '').trim() || undefined,
        notes: (r.notes || r.catatan || r.note || '').trim() || undefined,
      };
    });
}

export function mapRowsToInvoices(
  rows: Record<string, string>[],
  fallbackBatch: number
): InvoiceRecord[] {
  return rows
    .filter((r) => (r.customer_name || r.customer || '').trim().length > 0)
    .map((r, idx) => {
      const batch = parseInt(r.batch || String(fallbackBatch), 10) || fallbackBatch;
      const feeHcBox = Number(r.fee_hc_box || 0) || 0;
      const feeWh = Number(r.fee_wh || 0) || 0;
      const dp = Number(r.dp || 0) || 0;
      const baseItemFee = Number(r.base_item_fee || 0) || 0;
      const parsedTotal = Number(r.total || 0);
      const total = parsedTotal > 0 ? parsedTotal : Math.max(0, baseItemFee + feeHcBox + feeWh - dp);
      return {
        id: (r.id || r.nomor || '').trim() || `INV-B${batch}-IMP${String(idx + 1).padStart(2, '0')}`,
        batch,
        customerId: (r.customer_id || '').trim().toUpperCase() || null,
        customerName: (r.customer_name || r.customer || '').trim(),
        weightKg: parseFloat(r.weight_kg || '0') || 0,
        feeHcBox,
        feeWh,
        dp,
        baseItemFee,
        total,
        pic: (r.pic || 'Owner').trim(),
        status: normalizeInvoiceStatus(r.status || r.pembayaran),
        createdAt: (r.created_at || r.tanggal || todaySlug()).trim(),
        itemIds: [],
      };
    });
}

export function mapRowsToCustomers(rows: Record<string, string>[]): CustomerRecord[] {
  return rows
    .filter((r) => (r.id || r.customer_id || r.name || r.username || '').trim().length > 0)
    .map((r, idx) => {
      const rawName = (r.name || r.nama || r.username || '').trim();
      const rawUsername = (r.username || `@${rawName.replace(/\s+/g, '').toLowerCase()}`).trim();
      return {
        id: (r.id || r.customer_id || `IMP${String(idx + 1).padStart(4, '0')}`).trim().toUpperCase(),
        name: rawName || rawUsername,
        username: rawUsername.startsWith('@') ? rawUsername : `@${rawUsername}`,
        whatsapp: (r.whatsapp || r.wa || '-').trim(),
        isReturning: toBool(r.is_returning || r.customer_lama),
        createdAt: (r.created_at || todaySlug()).trim(),
      };
    });
}
