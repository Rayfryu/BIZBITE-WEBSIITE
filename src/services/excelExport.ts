import * as XLSX from 'xlsx';
import { Transaction, StandProfile } from '../types';

export interface ExcelExportOptions {
  stand: StandProfile;
  transactions: Transaction[];
  dateRangeLabel: string;
  startDate?: string;
  endDate?: string;
}

export function exportProfitReportToExcel(options: ExcelExportOptions) {
  const { stand, transactions, dateRangeLabel } = options;

  // 1. Calculate Aggregates
  const totalGrossRevenue = transactions.reduce((acc, t) => acc + t.totalAmount, 0);
  const totalCost = transactions.reduce((acc, t) => acc + t.totalCost, 0);
  const totalProfit = transactions.reduce((acc, t) => acc + t.totalProfit, 0);
  const totalCount = transactions.length;
  const profitMargin = totalGrossRevenue > 0 ? ((totalProfit / totalGrossRevenue) * 100).toFixed(1) + '%' : '0%';

  // Sheet 1: Summary Sheet
  const summaryData = [
    ['BIZBITE - LAPORAN KEUANGAN & PROFIT KANTIN SEKOLAH'],
    ['Nama Stand / Toko', stand.name],
    ['Pemilik / Penanggung Jawab', stand.ownerName],
    ['Lokasi Stand', stand.location],
    ['Periode Laporan', dateRangeLabel],
    ['Tanggal Generate', new Date().toLocaleString('id-ID')],
    [],
    ['METRIK UTAMA', 'NILAI (RUPIAH)'],
    ['Total Omset / Pendapatan Kotor', totalGrossRevenue],
    ['Total Harga Modal (HPP)', totalCost],
    ['Total Laba Bersih (Net Profit)', totalProfit],
    ['Margin Keuntungan Bersih', profitMargin],
    ['Total Jumlah Transaksi', totalCount],
    ['Rata-rata Nilai per Transaksi', totalCount > 0 ? Math.round(totalGrossRevenue / totalCount) : 0],
    [],
    ['Catatan Administrasi:', 'Laporan resmi tercatat pada sistem Bizbite Smart School Canteen.'],
  ];

  // Sheet 2: Transactions Detail
  const transactionsData = [
    [
      'No',
      'No. Invoice',
      'Tanggal & Waktu',
      'Pembeli / Catatan',
      'Metode Bayar',
      'Total Item',
      'Total Omset (Rp)',
      'Total Modal (Rp)',
      'Laba Bersih (Rp)',
    ],
  ];

  transactions.forEach((tx, idx) => {
    const totalQty = tx.items.reduce((sum, item) => sum + item.quantity, 0);
    const dateFormatted = new Date(tx.timestamp).toLocaleString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

    transactionsData.push([
      (idx + 1).toString(),
      tx.invoiceNumber,
      dateFormatted,
      tx.buyerName || 'Pembeli Fisik',
      tx.paymentMethod,
      totalQty.toString(),
      tx.totalAmount.toString(),
      tx.totalCost.toString(),
      tx.totalProfit.toString(),
    ]);
  });

  // Add summary row at the bottom of transactions
  transactionsData.push([
    '',
    'TOTAL KESELURUHAN',
    '',
    '',
    '',
    '',
    totalGrossRevenue.toString(),
    totalCost.toString(),
    totalProfit.toString(),
  ]);

  // Sheet 3: Product Breakdown
  const productMap = new Map<
    string,
    { name: string; quantity: number; revenue: number; cost: number; profit: number }
  >();

  transactions.forEach((tx) => {
    tx.items.forEach((item) => {
      const existing = productMap.get(item.productId) || {
        name: item.productName,
        quantity: 0,
        revenue: 0,
        cost: 0,
        profit: 0,
      };
      existing.quantity += item.quantity;
      existing.revenue += item.subtotal;
      existing.cost += item.costPrice * item.quantity;
      existing.profit += item.profit;
      productMap.set(item.productId, existing);
    });
  });

  const productBreakdownData = [
    [
      'No',
      'Nama Produk',
      'Qty Terjual',
      'Total Pendapatan (Rp)',
      'Total Modal (Rp)',
      'Laba Bersih (Rp)',
      'Kontribusi Laba %',
    ],
  ];

  let pIdx = 1;
  productMap.forEach((p) => {
    const contribution = totalProfit > 0 ? ((p.profit / totalProfit) * 100).toFixed(1) + '%' : '0%';
    productBreakdownData.push([
      pIdx.toString(),
      p.name,
      p.quantity.toString(),
      p.revenue.toString(),
      p.cost.toString(),
      p.profit.toString(),
      contribution,
    ]);
    pIdx++;
  });

  // Create Workbook
  const workbook = XLSX.utils.book_new();

  const wsSummary = XLSX.utils.aoa_to_sheet(summaryData);
  const wsTransactions = XLSX.utils.aoa_to_sheet(transactionsData);
  const wsProducts = XLSX.utils.aoa_to_sheet(productBreakdownData);

  // Set column widths for readability
  wsSummary['!cols'] = [{ wch: 30 }, { wch: 35 }];
  wsTransactions['!cols'] = [
    { wch: 6 },
    { wch: 22 },
    { wch: 20 },
    { wch: 22 },
    { wch: 15 },
    { wch: 12 },
    { wch: 18 },
    { wch: 18 },
    { wch: 18 },
  ];
  wsProducts['!cols'] = [
    { wch: 6 },
    { wch: 32 },
    { wch: 14 },
    { wch: 22 },
    { wch: 20 },
    { wch: 20 },
    { wch: 18 },
  ];

  XLSX.utils.book_append_sheet(workbook, wsSummary, 'Ringkasan Laporan');
  XLSX.utils.book_append_sheet(workbook, wsTransactions, 'Rincian Transaksi');
  XLSX.utils.book_append_sheet(workbook, wsProducts, 'Performa Produk');

  // Generate clean filename
  const cleanStandName = stand.name.replace(/[^a-zA-Z0-9]/g, '_').slice(0, 20);
  const cleanRange = dateRangeLabel.replace(/[^a-zA-Z0-9]/g, '_');
  const filename = `Bizbite_Laporan_${cleanStandName}_${cleanRange}.xlsx`;

  XLSX.writeFile(workbook, filename);
}
