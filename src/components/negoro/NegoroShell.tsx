import Link from "next/link";
import { WaIcon } from "@/components/Icon";
import { EMAIL, WA_TAMPIL } from "@/lib/kontak";
import { waNegoro } from "@/lib/negoro-kontak";
import { getSettings } from "@/lib/settings";
import "./negoro.css";

// Kerangka situs Negoro Aone (gaya KV A-One Trawas): header dengan logo A-One Trawas, isi, footer.
// Tidak memakai merek atau menu silang The Spirit of Majapahit.
export default async function NegoroShell({ children, cta = true, wa = true }: { children: React.ReactNode; cta?: boolean; wa?: boolean }) {
  const s = await getSettings();
  const uji = !["manual", "midtrans"].includes(process.env.PAYMENT_MODE ?? "");
  return (
    <div className="lux ng">
      {uji && <div className="ng-uji">Mode uji: harga dan kuota tiket masih contoh. Pembayaran masih simulasi.</div>}
      <header className="ng-nav">
        {/* Lockup: logo A-One Trawas | garis tipis | Negoro A-One, dibaca "acara Negoro oleh A-One Trawas". */}
        <Link href="/" className="ng-logo" aria-label="Beranda Negoro A-One oleh A-One Trawas"><img src="/negoro/img/aone-trawas.svg" alt="" width={200} height={149} /><i className="ng-logo-garis" aria-hidden="true" /><span>Negoro<br />A-One</span></Link>
        <nav aria-label="Menu utama"><Link href="/#konsep">Konsep</Link><Link href="/#jadwal">Jadwal</Link><Link href="/#distrik">Distrik</Link><Link href="/#tiket">Tiket</Link><Link href="/#gelang">Gelang</Link></nav>
        <div className="ng-nav-r"><Link href="/cek-tiket" className="ng-cek">Cek tiket</Link>{cta && <Link href="/beli" className="btn r sm">Beli tiket</Link>}</div>
      </header>
      <main>{children}</main>
      <footer className="ng-foot">
        <div className="ng-foot-in">
          <div>
            <img src="/negoro/img/aone-trawas-putih.svg" alt="A-One Trawas" className="ng-foot-logo" width={200} height={149} />
            <p className="ng-script" style={{ marginTop: 14 }}>Dolan ing NEGoro <span className="ng-nw">A-ONE</span></p>
            <p className="ng-caps" style={{ marginTop: 8 }}>Dolan, Mangan, Nginep, Seneng Bareng</p>
            <p style={{ marginTop: 10 }}>{s.tanggalNegoro}. Puncak perayaan 31 Desember 2026 di A-One Trawas, Mojokerto, Jawa Timur.</p>
          </div>
          <div><h4>Pengunjung</h4><Link href="/beli">Beli tiket</Link><Link href="/cek-tiket">Cek e-ticket</Link><Link href="/#gelang">Gelang dan lucky draw</Link><Link href="/#faq">Tanya jawab</Link></div>
          <div><h4>Kontak panitia</h4><a href={waNegoro()} target="_blank" rel="noopener" className="ng-ic"><WaIcon size={16} />WhatsApp {WA_TAMPIL}</a><a href={`mailto:${EMAIL}?subject=${encodeURIComponent("Pertanyaan Negoro Aone")}`}>{EMAIL}</a></div>
        </div>
        <p className="ng-foot-bot">© 2026 NEGoro A-ONE · A-One Trawas</p>
      </footer>
      {wa && <a className="ng-wa" href={waNegoro()} target="_blank" rel="noopener" aria-label="Tanya panitia lewat WhatsApp"><WaIcon size={20} /><span>Tanya panitia</span></a>}
    </div>
  );
}
