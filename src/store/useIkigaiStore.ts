import { useEffect, useState } from 'react';
import { INITIAL_STATE } from '../data/seed';
import {
  BatchSetting,
  CustomerRecord,
  IkigaiState,
  InvoiceRecord,
  InvoiceStatus,
  ProofPhoto,
  ServiceType,
  ShipmentItem,
} from '../types/ikigai';

const STORAGE_KEY = 'ikigai_portal_state_v1';

function loadInitialState(): IkigaiState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_STATE;
    const parsed = JSON.parse(raw) as Partial<IkigaiState>;
    if (!parsed.settings || !Array.isArray(parsed.items)) return INITIAL_STATE;
    return {
      settings: parsed.settings,
      customers: Array.isArray(parsed.customers) ? parsed.customers : INITIAL_STATE.customers,
      legacyCustomers: Array.isArray(parsed.legacyCustomers)
        ? parsed.legacyCustomers
        : INITIAL_STATE.legacyCustomers,
      items: parsed.items,
      invoices: Array.isArray(parsed.invoices) ? parsed.invoices : INITIAL_STATE.invoices,
    };
  } catch {
    return INITIAL_STATE;
  }
}

function getTodayFormatted(): { display: string; iso: string; prettyId: string } {
  const now = new Date();
  const dd = String(now.getDate()).padStart(2, '0');
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const yyyy = now.getFullYear();
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  return {
    display: `${dd}/${mm}/${yyyy}`,
    iso: `${yyyy}-${mm}-${dd}`,
    prettyId: `${now.getDate()} ${months[now.getMonth()]} ${yyyy}`,
  };
}

function formatIsoToDisplay(iso?: string): string | undefined {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return undefined;
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}

function addDaysFormatted(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
}

export function generateCustomerId(username: string, whatsapp: string, prefix?: string): string {
  const cleanPrefix = (prefix || username.replace(/[^a-zA-Z]/g, '').slice(0, 4) || 'IKIG')
    .toUpperCase()
    .replace(/[^A-Z]/g, '')
    .slice(0, 6);
  const paddedPrefix = cleanPrefix.length >= 3 ? cleanPrefix : (cleanPrefix + 'IKG').slice(0, 4);
  const waDigits = whatsapp.replace(/\D/g, '');
  const last4 = (waDigits.slice(-4) || '0001').padStart(4, '0');
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const rand =
    chars[Math.floor(Math.random() * chars.length)] +
    chars[Math.floor(Math.random() * chars.length)];
  return `${paddedPrefix}${last4}${rand}`;
}

export function useIkigaiStore() {
  const [state, setState] = useState<IkigaiState>(loadInitialState);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage quota failures
    }
  }, [state]);

  const registerCustomerId = (payload: {
    username: string;
    whatsapp: string;
    prefix?: string;
    isReturning: boolean;
  }): CustomerRecord => {
    const today = getTodayFormatted();
    const id = generateCustomerId(payload.username, payload.whatsapp, payload.prefix);
    const displayName = payload.username.replace(/^@/, '').trim() || id;
    const record: CustomerRecord = {
      id,
      name: displayName,
      username: payload.username.startsWith('@') ? payload.username.trim() : `@${payload.username.trim()}`,
      whatsapp: payload.whatsapp.trim(),
      isReturning: payload.isReturning,
      createdAt: today.prettyId,
    };
    setState((prev) => ({
      ...prev,
      customers: [record, ...prev.customers],
    }));
    return record;
  };

  const submitOrder = (payload: {
    service: ServiceType;
    customerId: string;
    username?: string;
    shipDate?: string; // YYYY-MM-DD
    itemName: string;
    qty: string;
    resi: string;
    notes?: string;
    proofPhotos?: ProofPhoto[];
    batch?: number;
  }): ShipmentItem => {
    const today = getTodayFormatted();
    const shipDisplay = formatIsoToDisplay(payload.shipDate) || today.display;
    const existingCustomer = state.customers.find(
      (c) => c.id.toUpperCase() === payload.customerId.trim().toUpperCase()
    );
    const photos = payload.proofPhotos && payload.proofPhotos.length > 0 ? payload.proofPhotos : undefined;
    const newItem: ShipmentItem = {
      id: `itm-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      batch: payload.batch ?? state.settings.activeBatch,
      service: payload.service,
      customerId: payload.customerId.trim().toUpperCase(),
      customerName: existingCustomer?.name || payload.username?.trim() || payload.customerId.trim().toUpperCase(),
      itemName: payload.itemName.trim(),
      qty: payload.qty.trim() || '1',
      resi: payload.resi.trim() || '-',
      date: shipDisplay,
      isoDate: payload.shipDate || today.iso,
      shipDate: shipDisplay,
      arrivedWhThai: false,
      arrivedIndo: false,
      packingChecked: false,
      siapShipping: false,
      isUnclaimed: false,
      notes: payload.notes?.trim() || undefined,
      photoUrl: photos?.[0]?.dataUrl,
      proofPhotos: photos,
      proofLinkLabel: photos ? `${photos.length} Foto Bukti Upload` : undefined,
    };
    setState((prev) => ({
      ...prev,
      items: [newItem, ...prev.items],
    }));
    return newItem;
  };

  const updateItem = (itemId: string, patch: Partial<ShipmentItem>) => {
    setState((prev) => ({
      ...prev,
      items: prev.items.map((item) => (item.id === itemId ? { ...item, ...patch } : item)),
    }));
  };

  const markItemUnclaimed = (itemId: string, reason: string) => {
    const today = getTodayFormatted();
    const deadline = addDaysFormatted(30);
    setState((prev) => ({
      ...prev,
      items: prev.items.map((item) =>
        item.id === itemId
          ? {
              ...item,
              isUnclaimed: true,
              originalUsername: item.customerName,
              originalCustomerId: item.customerId || '-',
              customerId: null,
              customerName: 'NOT FOUND',
              unclaimedMarkedDate: today.prettyId,
              claimDeadlineDate: deadline,
              claimDaysLeft: 30,
              unclaimedReason: reason || 'Tidak ada kode Ikigai',
              notes: `${item.service} | Unclaimed ${today.display}${reason ? ` · ${reason}` : ''}`,
            }
          : item
      ),
    }));
  };

  const claimUnclaimedItem = (itemId: string, ownerCustomerId?: string, ownerName?: string) => {
    setState((prev) => {
      const cust = ownerCustomerId
        ? prev.customers.find((c) => c.id.toUpperCase() === ownerCustomerId.toUpperCase())
        : undefined;
      return {
        ...prev,
        items: prev.items.map((item) =>
          item.id === itemId
            ? {
                ...item,
                isUnclaimed: false,
                customerId: cust?.id || ownerCustomerId?.toUpperCase() || item.originalCustomerId || null,
                customerName: cust?.name || ownerName || item.originalUsername || 'Claimed Owner',
                claimDaysLeft: null,
                notes: `${item.notes || item.service} | Claimed`,
              }
            : item
        ),
      };
    });
  };

  const restoreUnclaimedItem = (itemId: string) => {
    setState((prev) => ({
      ...prev,
      items: prev.items.map((item) =>
        item.id === itemId
          ? {
              ...item,
              isUnclaimed: false,
              customerId:
                item.originalCustomerId && item.originalCustomerId !== '-'
                  ? item.originalCustomerId
                  : null,
              customerName:
                item.originalUsername && item.originalUsername !== 'tidak tercatat'
                  ? item.originalUsername
                  : 'Customer',
            }
          : item
      ),
    }));
  };

  const createInvoice = (payload: {
    batch: number;
    customerId: string | null;
    customerName: string;
    weightKg: number;
    feeHcBox: number;
    feeWh: number;
    dp: number;
    baseItemFee: number;
    itemIds: string[];
    pic?: string;
    notes?: string;
  }): InvoiceRecord => {
    const today = getTodayFormatted();
    const total = Math.max(0, payload.baseItemFee + payload.feeHcBox + payload.feeWh - payload.dp);
    const sameBatch = state.invoices.filter((i) => i.batch === payload.batch);
    const seq = String(sameBatch.length + 1).padStart(3, '0');
    const newInv: InvoiceRecord = {
      id: `INV-B${payload.batch}-${seq}`,
      batch: payload.batch,
      customerId: payload.customerId,
      customerName: payload.customerName,
      weightKg: payload.weightKg,
      feeHcBox: payload.feeHcBox,
      feeWh: payload.feeWh,
      dp: payload.dp,
      baseItemFee: payload.baseItemFee,
      total,
      pic: payload.pic || 'Owner',
      status: 'BELUM LUNAS',
      createdAt: today.prettyId,
      itemIds: payload.itemIds,
      notes: payload.notes,
    };
    setState((prev) => ({
      ...prev,
      invoices: [newInv, ...prev.invoices],
    }));
    return newInv;
  };

  const updateInvoiceStatus = (invoiceId: string, status: InvoiceStatus) => {
    setState((prev) => ({
      ...prev,
      invoices: prev.invoices.map((inv) => (inv.id === invoiceId ? { ...inv, status } : inv)),
    }));
  };

  const assignLegacyCustomerId = (legacyId: string, newId: string) => {
    const today = getTodayFormatted();
    setState((prev) => {
      const legacy = prev.legacyCustomers.find((l) => l.id === legacyId);
      if (!legacy) return prev;
      const newCustomer: CustomerRecord = {
        id: newId.toUpperCase(),
        name: legacy.trackingName,
        username: legacy.trackingName.startsWith('@') ? legacy.trackingName : `@${legacy.trackingName.replace(/\s+/g, '').toLowerCase()}`,
        whatsapp: legacy.contact !== '-' ? legacy.contact : '-',
        isReturning: true,
        createdAt: today.prettyId,
      };
      return {
        ...prev,
        legacyCustomers: prev.legacyCustomers.filter((l) => l.id !== legacyId),
        customers: [newCustomer, ...prev.customers],
      };
    });
  };

  const linkLegacyCustomerId = (legacyId: string, existingCustomerId: string) => {
    setState((prev) => ({
      ...prev,
      legacyCustomers: prev.legacyCustomers.filter((l) => l.id !== legacyId),
      items: prev.items.map((item) => {
        const legacy = prev.legacyCustomers.find((l) => l.id === legacyId);
        if (legacy && item.customerName === legacy.trackingName) {
          return { ...item, customerId: existingCustomerId };
        }
        return item;
      }),
    }));
  };

  const saveSettings = (patch: Partial<BatchSetting>) => {
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    const today = getTodayFormatted();
    setState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        ...patch,
        lastSyncedAt: `${today.prettyId}, ${hh}:${mm} WIB`,
      },
    }));
  };

  const resetAllData = () => {
    setState(INITIAL_STATE);
    localStorage.removeItem(STORAGE_KEY);
  };

  const importTrackingItems = (incoming: ShipmentItem[], mode: 'merge' | 'replace') => {
    setState((prev) => {
      if (mode === 'replace') {
        return { ...prev, items: incoming };
      }
      const map = new Map<string, ShipmentItem>();
      prev.items.forEach((item) => map.set(item.id, item));
      incoming.forEach((item) => {
        const existing = map.get(item.id);
        map.set(item.id, existing ? { ...existing, ...item } : item);
      });
      return { ...prev, items: Array.from(map.values()) };
    });
  };

  const importInvoices = (incoming: InvoiceRecord[], mode: 'merge' | 'replace') => {
    setState((prev) => {
      if (mode === 'replace') {
        return { ...prev, invoices: incoming };
      }
      const map = new Map<string, InvoiceRecord>();
      prev.invoices.forEach((inv) => map.set(inv.id, inv));
      incoming.forEach((inv) => {
        const existing = map.get(inv.id);
        map.set(inv.id, existing ? { ...existing, ...inv } : inv);
      });
      return { ...prev, invoices: Array.from(map.values()) };
    });
  };

  const importCustomers = (incoming: CustomerRecord[], mode: 'merge' | 'replace') => {
    setState((prev) => {
      if (mode === 'replace') {
        return { ...prev, customers: incoming };
      }
      const map = new Map<string, CustomerRecord>();
      prev.customers.forEach((c) => map.set(c.id.toUpperCase(), c));
      incoming.forEach((c) => {
        const key = c.id.toUpperCase();
        const existing = map.get(key);
        map.set(key, existing ? { ...existing, ...c } : c);
      });
      return { ...prev, customers: Array.from(map.values()) };
    });
  };

  const getNextLegacyId = (): string => {
    const existing = state.customers
      .map((c) => c.id.match(/^IKG(\d+)$/))
      .filter(Boolean)
      .map((m) => parseInt(m![1], 10));
    const max = existing.length ? Math.max(...existing) : 0;
    return `IKG${String(max + 1).padStart(4, '0')}`;
  };

  return {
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
    resetAllData,
    importTrackingItems,
    importInvoices,
    importCustomers,
    getNextLegacyId,
  };
}
