/**
 * exporters.js
 * Report exports: PDF (jsPDF + autotable) and Excel (SheetJS). Both consume the
 * payload from GET /api/reports/summary.
 */

import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import { monthYear } from './format';

const fmt = (n, symbol = '$') =>
  `${n < 0 ? '-' : ''}${symbol}${Math.abs(Number(n || 0)).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

/** Build and download a multi-section PDF financial report. */
export function exportPDF(report) {
  const symbol = report.currency_symbol || '$';
  const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
  const range = `${monthYear(report.monthly.at(-1)?.year, report.monthly.at(-1)?.month) || 'start'} – ${
    monthYear(report.monthly[0]?.year, report.monthly[0]?.month) || 'now'
  }`;

  const header = () => {
    doc.setFontSize(14);
    doc.setTextColor(0, 120, 160);
    doc.text(`ROVTrack — Financial Report — ${range}`, 40, 36);
    doc.setDrawColor(0, 180, 220);
    doc.line(40, 44, 555, 44);
  };

  header();
  const s = report.summary;
  autoTable(doc, {
    startY: 56,
    head: [['Summary', 'Value']],
    body: [
      ['Current Balance', fmt(s.current_balance, symbol)],
      ['Total Accumulated Income', fmt(s.total_accumulated_income, symbol)],
      ['Total Expenses', fmt(s.total_expenses, symbol)],
      ['Net Profit', fmt(s.net_profit, symbol)],
      ['Trips Logged', String(s.trip_count)],
    ],
    theme: 'grid',
    headStyles: { fillColor: [10, 32, 53] },
    styles: { fontSize: 9 },
  });

  autoTable(doc, {
    startY: doc.lastAutoTable.finalY + 18,
    head: [['Trip', 'Start', 'End', 'Status', 'Rate/day', 'Days', 'Total']],
    body: report.trips.map((t) => [
      t.title, t.start_date, t.end_date || '—', t.status, fmt(t.daily_rate, symbol), t.working_days, fmt(t.total, symbol),
    ]),
    theme: 'striped',
    headStyles: { fillColor: [10, 32, 53] },
    styles: { fontSize: 8 },
  });

  autoTable(doc, {
    startY: doc.lastAutoTable.finalY + 18,
    head: [['Month', 'Working Days', 'From Trips', 'Allowances', 'Total', 'Credited']],
    body: report.monthly.map((m) => [
      `${m.month_name} ${m.year}`, m.total_working_days, fmt(m.income_from_trips, symbol), fmt(m.allowances, symbol), fmt(m.total_income, symbol), m.is_credited ? 'Yes' : 'No',
    ]),
    theme: 'striped',
    headStyles: { fillColor: [10, 32, 53] },
    styles: { fontSize: 8 },
  });

  autoTable(doc, {
    startY: doc.lastAutoTable.finalY + 18,
    head: [['Category', 'Amount']],
    body: report.expenseBreakdown.map((e) => [e.category, fmt(e.amount, symbol)]),
    theme: 'grid',
    headStyles: { fillColor: [10, 32, 53] },
    styles: { fontSize: 9 },
  });

  const pageCount = doc.internal.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(120, 120, 120);
    doc.text(`Page ${i} of ${pageCount}`, 500, 820);
  }

  doc.save(`ROVTrack-Report-${new Date().toISOString().slice(0, 10)}.pdf`);
}

/** Build and download an Excel workbook with Trips / Monthly Income / Transactions sheets. */
export function exportExcel(report) {
  const wb = XLSX.utils.book_new();

  const addSheet = (name, rows, widths) => {
    const ws = XLSX.utils.json_to_sheet(rows);
    if (widths) ws['!cols'] = widths.map((w) => ({ wch: w }));
    ws['!freeze'] = { xSplit: 0, ySplit: 1 };
    XLSX.utils.book_append_sheet(wb, ws, name);
  };

  addSheet(
    'Trips',
    report.trips.map((t) => ({
      Title: t.title, Start: t.start_date, End: t.end_date || '', Status: t.status,
      'Daily Rate': t.daily_rate, Allowance: t.allowance, 'Working Days': t.working_days, Total: t.total,
    })),
    [30, 12, 12, 10, 12, 12, 12, 12]
  );

  addSheet(
    'Monthly Income',
    report.monthly.map((m) => ({
      Month: `${m.month_name} ${m.year}`, 'Working Days': m.total_working_days,
      'From Trips': m.income_from_trips, Allowances: m.allowances, Total: m.total_income, Credited: m.is_credited ? 'Yes' : 'No',
    })),
    [18, 12, 12, 12, 12, 10]
  );

  addSheet(
    'Transactions',
    report.transactions.map((tx) => ({
      Date: tx.date, Type: tx.type, Category: tx.category, Description: tx.description || '', Amount: tx.amount,
    })),
    [12, 14, 18, 36, 12]
  );

  XLSX.writeFile(wb, `ROVTrack-Report-${new Date().toISOString().slice(0, 10)}.xlsx`);
}
