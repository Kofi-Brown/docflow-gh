import { PDFDocument, StandardFonts, rgb } from "https://esm.sh/pdf-lib@1.17.1";

const money = (value) => `GHS ${Number(value || 0).toLocaleString("en-GH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const clean = (value) => String(value ?? "").replace(/[\r\n]+/g, " ").trim();

export async function buildDocumentPdf({ document, business, customer, items }) {
  const pdf = await PDFDocument.create();
  const page = pdf.addPage([595.28, 841.89]);
  const regular = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const ink = rgb(0.12, 0.17, 0.25);
  const muted = rgb(0.39, 0.44, 0.52);
  const accent = rgb(0.10, 0.38, 0.58);
  const line = rgb(0.88, 0.90, 0.93);
  const left = 48;
  const right = 547;
  let y = 790;

  const text = (value, x, top, size = 10, font = regular, color = ink) => {
    page.drawText(clean(value), { x, y: top, size, font, color, maxWidth: right - x });
  };
  const rule = (top) => page.drawLine({ start: { x: left, y: top }, end: { x: right, y: top }, thickness: 1, color: line });

  text(business.business_name || "Your Business", left, y, 20, bold, accent);
  y -= 22;
  if (business.address) { text(business.address, left, y, 9, regular, muted); y -= 14; }
  if (business.phone || business.email) { text([business.phone, business.email].filter(Boolean).join("  |  "), left, y, 9, regular, muted); y -= 14; }
  page.drawText(String(document.document_type || "document").toUpperCase(), { x: 380, y: 790, size: 17, font: bold, color: ink });
  page.drawText(clean(document.document_number), { x: 380, y: 768, size: 10, font: regular, color: muted });
  y -= 12;
  rule(y); y -= 28;

  text("BILL TO", left, y, 8, bold, muted); y -= 17;
  text(customer?.name || "Walk-in customer", left, y, 12, bold); y -= 15;
  if (customer?.address) { text(customer.address, left, y, 9, regular, muted); y -= 13; }
  if (customer?.email || customer?.phone) { text([customer.email, customer.phone].filter(Boolean).join("  |  "), left, y, 9, regular, muted); y -= 13; }
  const issueDate = document.issue_date || new Date().toISOString().slice(0, 10);
  text("ISSUED", 390, y + 30, 8, bold, muted);
  text(issueDate, 390, y + 14, 10, regular);
  y -= 28;
  rule(y); y -= 25;

  text("DESCRIPTION", left, y, 8, bold, muted);
  text("QTY", 345, y, 8, bold, muted);
  text("UNIT PRICE", 395, y, 8, bold, muted);
  text("AMOUNT", 490, y, 8, bold, muted);
  y -= 16; rule(y); y -= 22;

  for (const item of items) {
    if (y < 180) break;
    text(item.description || "Item", left, y, 9);
    text(String(item.quantity ?? 0), 345, y, 9);
    text(money(item.unit_price), 395, y, 9);
    text(money(item.line_total), 490, y, 9, bold);
    y -= 24;
    rule(y); y -= 18;
  }

  const totalsY = Math.max(y - 5, 135);
  text("Subtotal", 390, totalsY, 9, regular, muted);
  text(money(document.subtotal), 490, totalsY, 9, regular);
  text("Tax", 390, totalsY - 18, 9, regular, muted);
  text(money(document.tax), 490, totalsY - 18, 9, regular);
  page.drawLine({ start: { x: 380, y: totalsY - 27 }, end: { x: right, y: totalsY - 27 }, thickness: 1, color: line });
  text("TOTAL", 390, totalsY - 48, 11, bold, accent);
  text(money(document.total), 475, totalsY - 48, 11, bold, accent);

  if (document.notes) {
    text("NOTES", left, 115, 8, bold, muted);
    const note = clean(document.notes).slice(0, 140);
    text(note, left, 98, 9, regular, ink);
  }
  page.drawText("Generated securely with Docflow GH", { x: left, y: 35, size: 8, font: regular, color: muted });
  return await pdf.save();
}
