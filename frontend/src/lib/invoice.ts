import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { InvoiceData } from './api';

export const SUPPORT_PHONE = '+91 87963 23876';
export const SUPPORT_PHONE_RAW = '918796323876';
export const SUPPORT_EMAIL = 'challansetu@gmail.com';

// jsPDF's built-in Helvetica has no ₹ glyph, so use "Rs." in the PDF to avoid tofu.
const rupee = (paise: number) =>
  `Rs. ${(paise / 100).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

function titleCase(s: string) {
  return s.toLowerCase().replace(/\b([a-z])/g, (_, c: string) => c.toUpperCase());
}
function cleanOffence(raw?: string) {
  let s = (raw || 'Traffic Violation').replace(/\s+/g, ' ').trim();
  const w = s.split(' ');
  if (w.length >= 2 && w.length % 2 === 0) {
    const h = w.length / 2;
    if (w.slice(0, h).join(' ').toLowerCase() === w.slice(h).join(' ').toLowerCase()) s = w.slice(0, h).join(' ');
  }
  return titleCase(s);
}

export function downloadInvoicePdf(inv: InvoiceData) {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const W = doc.internal.pageSize.getWidth();
  const M = 42;
  let y = 54;

  // ── Header ──
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.setTextColor(28, 28, 36);
  doc.text('ChallanSetu', M, y);
  doc.setFontSize(13);
  doc.setTextColor(107, 114, 128);
  doc.text('TAX INVOICE', W - M, y, { align: 'right' });

  y += 16;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(156, 163, 175);
  doc.text('Traffic challan settlement service', M, y);
  doc.text(`Invoice No: ${inv.invoiceNo}`, W - M, y, { align: 'right' });
  y += 12;
  doc.text(
    `Date: ${new Date(inv.date).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}`,
    W - M,
    y,
    { align: 'right' },
  );

  y += 22;
  doc.setDrawColor(229, 231, 235);
  doc.line(M, y, W - M, y);
  y += 24;

  // ── Billed to / Vehicle ──
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(107, 114, 128);
  doc.text('BILLED TO', M, y);
  doc.text('VEHICLE', W / 2, y);
  y += 15;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.setTextColor(28, 28, 36);
  doc.text(inv.customer.name || '-', M, y);
  doc.text(inv.vehicleNumber || '-', W / 2, y);
  y += 14;
  doc.setFontSize(10);
  doc.setTextColor(107, 114, 128);
  if (inv.customer.phone) doc.text(inv.customer.phone, M, y);
  if (inv.customer.email) {
    y += 13;
    doc.text(inv.customer.email, M, y);
  }

  y += 24;

  // ── Challan table ──
  autoTable(doc, {
    startY: y,
    head: [['#', 'Challan / Offence', 'Issued on', 'Amount']],
    body: inv.challans.map((c, i) => [
      String(i + 1),
      cleanOffence(c.offence),
      c.dateChallan || '-',
      rupee(Math.round((c.amount || 0) * 100)),
    ]),
    styles: { font: 'helvetica', fontSize: 9, cellPadding: 7, textColor: [28, 28, 36], lineColor: [235, 237, 240] },
    headStyles: { fillColor: [28, 28, 36], textColor: [255, 255, 255], fontStyle: 'bold' },
    columnStyles: { 0: { cellWidth: 26 }, 3: { halign: 'right', cellWidth: 90 } },
    margin: { left: M, right: M },
  });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let ay = (doc as any).lastAutoTable.finalY + 20;

  // ── Totals ──
  const labelX = W - M - 200;
  const valX = W - M;
  const totalRow = (label: string, val: string, bold = false) => {
    doc.setFont('helvetica', bold ? 'bold' : 'normal');
    doc.setFontSize(bold ? 12 : 10);
    doc.setTextColor(bold ? 28 : 107, bold ? 28 : 114, bold ? 36 : 128);
    doc.text(label, labelX, ay);
    doc.setTextColor(28, 28, 36);
    doc.text(val, valX, ay, { align: 'right' });
    ay += bold ? 22 : 17;
  };
  totalRow('Challan amount', rupee(inv.breakdown.challanAmount));
  totalRow(`Convenience fee (x${inv.breakdown.count})`, rupee(inv.breakdown.convenienceFee));
  if (inv.breakdown.gst > 0) totalRow('GST (18%)', rupee(inv.breakdown.gst));
  if (inv.breakdown.gatewayFee > 0) totalRow('Payment gateway', rupee(inv.breakdown.gatewayFee));
  doc.setDrawColor(229, 231, 235);
  doc.line(labelX, ay - 8, valX, ay - 8);
  totalRow('Total paid', rupee(inv.breakdown.total), true);

  // ── Payment details ──
  ay += 12;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(107, 114, 128);
  doc.text('PAYMENT DETAILS', M, ay);
  ay += 15;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(28, 28, 36);
  doc.text(`Payment ID: ${inv.paymentId || '-'}`, M, ay);
  ay += 13;
  doc.text(`Order ID: ${inv.orderId}`, M, ay);
  ay += 13;
  doc.setTextColor(16, 128, 80);
  doc.setFont('helvetica', 'bold');
  doc.text('Status: PAID', M, ay);

  // ── Footer note ──
  ay += 26;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(156, 163, 175);
  const note =
    "The challan amount is paid to the respective government authority. The convenience fee is ChallanSetu's service charge. If an OTP is required to complete your challan settlement, our team will contact you on your registered mobile number.";
  const lines = doc.splitTextToSize(note, W - 2 * M);
  doc.text(lines, M, ay);
  ay += lines.length * 11 + 10;
  doc.setTextColor(107, 114, 128);
  doc.setFontSize(9);
  doc.text(`Support: ${SUPPORT_PHONE}   |   ${SUPPORT_EMAIL}`, M, ay);
  ay += 15;
  doc.setTextColor(156, 163, 175);
  doc.setFontSize(9);
  doc.text('Thank you for choosing ChallanSetu.', M, ay);

  doc.save(`ChallanSetu-Invoice-${inv.invoiceNo}.pdf`);
}
