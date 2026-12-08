import { Suspense } from "react";
import Shell from "@/components/Shell";
import TiketForm from "@/components/TiketForm";
import { paymentMode } from "@/lib/midtrans";
import { checkInAcara, getSettings, pilihanAcara, terpakai } from "@/lib/settings";

export const dynamic = "force-dynamic";
export const metadata = { title: { absolute: "Beli tiket NEGoro A-ONE" }, robots: { index: false } };

export default async function Beli() {
  const [s, used] = await Promise.all([getSettings(), terpakai()]);
  const pilihan = pilihanAcara(s, "negoro");
  const sisa = Object.fromEntries(pilihan.map((p) => [p.id, Math.max(0, p.kuota - (used[p.id] ?? 0))]));
  return (
    <Shell site="negoro" cta={false} wa={false}>
      {s.dibuka ? (
        <Suspense><TiketForm event="negoro" nama="Negoro Aone" judul={s.presaleNegoro && s.diskonNegoro > 0 ? `Tiket NEGoro A-ONE · presale hemat ${s.diskonNegoro}%` : "Tiket NEGoro A-ONE"} pilihan={pilihan} sisa={sisa} settings={s} checkIn={checkInAcara(s, "negoro")} qrisOnly={paymentMode() === "manual"} addon={false} /></Suspense>
      ) : (
        <div className="pagehead" style={{ minHeight: "60vh", paddingTop: 80 }}><p className="eb">Tiket</p><h1>Penjualan tiket sedang <span className="it">ditutup.</span></h1></div>
      )}
    </Shell>
  );
}
