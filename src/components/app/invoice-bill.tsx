import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useBrand } from "@/lib/brand";

const SHOP_PHONES = "ĐT: 0913 884 827 – 0899 911 245";
import { round3 } from "@/lib/calc";
import { fmtDate, fmtDateTime, fmtMoney, fmtNum, MONEY_UNIT } from "@/lib/format";

export type InvoiceLine = { key: string; name: string; code?: string | undefined; quantity: number; unit_price: number; amount: number };

/**
 * Printable receipt sized for an 80mm thermal roll: hidden on screen, the only thing shown by
 * window.print() (see @media print in styles.css).
 */
export function InvoiceBill({ code, date, customer, phone, plate, vehicleName, note, lines, totalAmount, surcharge }: {
  code: string; date: string; customer: string | null; phone?: string | null; plate?: string | null; vehicleName?: string | null;
  note?: string | null; lines: InvoiceLine[]; totalAmount: number; surcharge: number;
}) {
  const brand = useBrand();
  const totalQty = round3(lines.reduce((s, l) => s + l.quantity, 0));
  // Rendered straight under <body> so printing can drop the whole app (display:none) and
  // leave only the receipt: one page, no blank pages from the hidden app layout.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted) return null;
  return createPortal(
    <section data-print-bill className="hidden w-[80mm] bg-white px-[4mm] pt-[3mm] pb-[6mm] text-[12px] leading-snug text-black">
      <header className="text-center">
        <p className="text-[16px] font-bold uppercase">{brand.name}</p>
        {brand.subtitle && <p>{brand.subtitle}</p>}
        <p className="mt-0.5 font-medium">{SHOP_PHONES}</p>
      </header>
      <Sep />
      <p className="text-center text-[14px] font-bold">HÓA ĐƠN BÁN HÀNG</p>
      <div className="mt-1.5 space-y-0.5">
        <Kv k="Số HĐ" v={code} />
        <Kv k="Ngày bán" v={fmtDate(date)} />
        <Kv k="In lúc" v={fmtDateTime(new Date().toISOString())} />
        <Kv k="Khách hàng" v={customer || "Khách lẻ"} />
        {phone && <Kv k="SĐT" v={phone} />}
        {(plate || vehicleName) && <Kv k="Xe" v={[vehicleName, plate].filter(Boolean).join(" · ")} />}
      </div>
      <Sep />
      <div className="flex justify-between font-bold">
        <span>SL × Đơn giá</span><span>Thành tiền</span>
      </div>
      <Sep thin />
      <ul className="space-y-1.5">
        {lines.map((l, i) => (
          <li key={l.key}>
            <p className="font-semibold">{i + 1}. {l.name}{l.code && <span className="font-normal"> ({l.code})</span>}</p>
            <div className="num flex justify-between pl-3">
              <span>{fmtNum(l.quantity)} × {fmtMoney(l.unit_price)}</span>
              <span className="font-semibold">{fmtMoney(l.amount)}</span>
            </div>
          </li>
        ))}
      </ul>
      <Sep />
      <div className="space-y-0.5">
        <Kv k={`Tổng số lượng`} v={fmtNum(totalQty)} />
        <Kv k="Tổng tiền hàng" v={fmtMoney(totalAmount)} />
        {surcharge > 0 && <Kv k="Phụ thu / Tip" v={fmtMoney(surcharge)} />}
      </div>
      <Sep />
      <div className="flex items-baseline justify-between text-[15px] font-bold">
        <span>TỔNG THANH TOÁN</span><span className="num">{fmtMoney(round3(totalAmount + surcharge))}</span>
      </div>
      <p className="text-right text-[11px]">Đơn vị: {MONEY_UNIT}</p>
      {note && <><Sep thin /><p>Ghi chú: {note}</p></>}
      <Sep />
      <footer className="text-center">
        <p className="font-semibold">Cảm ơn quý khách!</p>
        <p>Hẹn gặp lại</p>
      </footer>
    </section>,
    document.body,
  );
}

/**
 * Print the receipt on a page exactly 80mm wide and as long as the receipt, so the browser
 * does not fall back to A4. CSS alone cannot say "height = content" for @page.
 */
export function printReceipt() {
  const bill = document.querySelector<HTMLElement>("[data-print-bill]");
  if (!bill) return window.print();
  bill.style.cssText = "display:block;position:fixed;left:-10000px;top:0";
  // A few mm of slack so rounding never pushes the last line onto a second page.
  const heightMm = Math.ceil((bill.offsetHeight * 25.4) / 96) + 4;
  bill.style.cssText = "";
  const page = document.createElement("style");
  page.textContent = `@page { size: 80mm ${heightMm}mm; margin: 0; }`;
  document.head.appendChild(page);
  window.print();
  page.remove();
}

function Kv({ k, v }: { k: string; v: React.ReactNode }) {
  return <div className="flex justify-between gap-3"><span>{k}</span><span className="num text-right font-medium">{v}</span></div>;
}

function Sep({ thin }: { thin?: boolean }) {
  return <hr className={thin ? "my-1.5 border-0 border-t border-dotted border-black" : "my-2 border-0 border-t border-dashed border-black"} />;
}
