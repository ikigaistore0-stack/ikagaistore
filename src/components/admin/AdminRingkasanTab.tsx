import { useMemo } from 'react';
import { AdminTab, InvoiceRecord, ShipmentItem, TrackingFilterPill } from '../../types/ikigai';
import { PinkSparkle } from '../Icons';

interface AdminRingkasanTabProps {
  selectedBatch: number;
  onChangeBatch: (batch: number) => void;
  items: ShipmentItem[];
  invoices: InvoiceRecord[];
  availableBatches: number[];
  onRefresh: () => void;
  onOpenTrackingFilter: (filter: TrackingFilterPill) => void;
  onNavigateTab: (tab: AdminTab) => void;
}

export function AdminRingkasanTab({
  selectedBatch,
  onChangeBatch,
  items,
  invoices,
  availableBatches,
  onRefresh,
  onOpenTrackingFilter,
  onNavigateTab,
}: AdminRingkasanTabProps) {
  const stats = useMemo(() => {
    const batchItems = items.filter((i) => !i.isUnclaimed && i.batch === selectedBatch);
    const groups = new Map<string, ShipmentItem[]>();
    for (const item of batchItems) {
      const key = `${item.customerId || '-'}::${item.customerName}`;
      groups.set(key, [...(groups.get(key) || []), item]);
    }

    let belumArrivedIndo = 0;
    let perluDicekPacking = 0;
    let siapDibuatInvoice = 0;

    groups.forEach((groupItems, key) => {
      const [cid, cname] = key.split('::');
      const hasNotArrived = groupItems.some((i) => !i.arrivedIndo);
      const hasUnpackedArrived = groupItems.some((i) => i.arrivedIndo && !i.packingChecked);
      const allReady = groupItems.every((i) => i.arrivedIndo && i.packingChecked);
      const hasInvoice = invoices.some(
        (inv) =>
          inv.batch === selectedBatch &&
          inv.status !== 'BATAL' &&
          ((cid !== '-' && inv.customerId === cid) || inv.customerName === cname)
      );

      if (hasNotArrived) belumArrivedIndo += 1;
      if (hasUnpackedArrived) perluDicekPacking += 1;
      if (allReady && !hasInvoice) siapDibuatInvoice += 1;
    });

    const belumLunas = invoices.filter(
      (inv) => inv.batch === selectedBatch && inv.status === 'BELUM LUNAS'
    ).length;

    return {
      totalCustomer: groups.size,
      belumArrivedIndo,
      perluDicekPacking,
      siapDibuatInvoice,
      belumLunas,
    };
  }, [items, invoices, selectedBatch]);

  const kpiTiles: {
    label: string;
    value: number;
    onClick: () => void;
  }[] = [
    {
      label: 'TOTAL CUSTOMER',
      value: stats.totalCustomer,
      onClick: () => onOpenTrackingFilter('semua'),
    },
    {
      label: 'BELUM ARRIVED INDO',
      value: stats.belumArrivedIndo,
      onClick: () => onOpenTrackingFilter('belum_arrived'),
    },
    {
      label: 'PERLU DICEK PACKING',
      value: stats.perluDicekPacking,
      onClick: () => onOpenTrackingFilter('perlu_packing'),
    },
    {
      label: 'SIAP DIBUAT INVOICE',
      value: stats.siapDibuatInvoice,
      onClick: () => onOpenTrackingFilter('siap_invoice'),
    },
    {
      label: 'BELUM LUNAS',
      value: stats.belumLunas,
      onClick: () => onNavigateTab('invoice'),
    },
  ];

  return (
    <section className="card-admin p-5 sm:p-7 space-y-5">
      <div className="flex items-center gap-2">
        <PinkSparkle className="w-4 h-4" />
        <h2 className="font-display text-[19px] font-bold tracking-tight text-[#1B3B73] uppercase">
          RINGKASAN BATCH
        </h2>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <select
          value={String(selectedBatch)}
          onChange={(e) => onChangeBatch(Number(e.target.value))}
          aria-label="Pilih Batch Ringkasan"
          className="h-11 min-w-[200px] sm:min-w-[230px] rounded-2xl border-[1.5px] border-[#E80F7D]/45 bg-white px-4 text-[14px] font-semibold text-[#1B3B73] focus:border-[#E80F7D]"
        >
          {availableBatches.map((b) => (
            <option key={b} value={String(b)}>
              Batch {b}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={onRefresh}
          className="h-11 px-5 rounded-2xl border border-[#F0D5DF] bg-white text-[13.5px] font-bold text-[#1B3B73] hover:border-[#E80F7D] transition-colors whitespace-nowrap"
        >
          Muat ulang
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {kpiTiles.map((tile) => (
          <button
            key={tile.label}
            type="button"
            onClick={tile.onClick}
            className="text-left rounded-2xl bg-[#FFF0F5] hover:bg-[#FCE5EE] border border-transparent hover:border-[#F4C4D7] px-5 py-4 transition-colors"
          >
            <div className="text-[11px] font-semibold tracking-wide text-[#7A7D8C] uppercase">
              {tile.label}
            </div>
            <div className="font-display text-[32px] font-bold text-[#1B3B73] mt-1 tabular-nums leading-none">
              {tile.value}
            </div>
          </button>
        ))}
      </div>

      <p className="text-[12.5px] text-[#7A7D8C]">Klik kotak untuk membuka daftarnya.</p>
    </section>
  );
}
