import Link from "next/link";
import Shell from "@/components/Shell";
import Icon, { WaIcon } from "@/components/Icon";
import { rupiah } from "@/lib/format";
import { MIN_ZONA } from "@/lib/negoro";
import { waNegoro } from "@/lib/negoro-kontak";
import { getSettings, pilihanAcara, terpakai } from "@/lib/settings";
import HitungMundur from "@/components/negoro/HitungMundur";
import { AturanGelang, AturanPengunjung, FaqKelompok, InfoPengunjung, Kepala, Matahari, PaketMenginap, PetaLayanan, Rundown, bacaOpsi, hariPertama } from "@/components/negoro/OpsiIsi";

export const dynamic = "force-dynamic";
export const metadata = {
  title: { absolute: "Dolan ing NEGoro A-ONE · Tahun Baru di A-One Trawas" },
  description: "NEGoro A-ONE, perayaan Tahun Baru di A-One Trawas, Mojokerto. 30 Desember 2026 sampai 1 Januari 2027, puncak acara 31 Desember. Dolan, Mangan, Nginep, Seneng Bareng.",
  openGraph: { title: "Dolan ing NEGoro A-ONE", description: "Perayaan Tahun Baru di A-One Trawas, 30 Desember 2026 sampai 1 Januari 2027.", images: ["/negoro/img/judul.png"], locale: "id_ID", type: "website" },
};

// Isi mengikuti KV dan brief acara dari A-One Trawas (8 Des 2026).
const JADWAL: [string, string, string[], boolean][] = [
  ["Rabu", "30 Desember 2026", ["Kedatangan dan check-in tamu", "Pembukaan pengalaman NEGoro A-ONE", "Aktivasi berbagai distrik", "Aktivitas keluarga dan hiburan"], false],
  ["Kamis", "31 Desember 2026", ["Aktivasi seluruh distrik", "Program kuliner, permainan, dan hiburan", "Puncak acara dan perayaan pergantian tahun"], true],
  ["Jumat", "1 Januari 2027", ["Aktivitas pagi dan pengalaman santai", "Sarapan dan waktu bersama keluarga", "Penutupan program serta check-out"], false],
];
const DISTRIK: [string, string, string[]][] = [
  ["Hiburan", "Live music, pertunjukan, dan hiburan.", ["Live acoustic", "Live band", "Local komika", "Street magicians", "MC", "Dancer", "Balon harapan", "Layar tancep", "Kembang api", "Photo booth"]],
  ["Kuliner", "Aurora Resto, Sky Resto, Kedai Kita, food stall, jajanan lokal, dan coffee booth.", ["Sky Resto", "Aurora", "Ayam Hitam", "Kedai Kita", "Polo pendem", "Aneka gorengan", "Coffee stall"]],
  ["Ketangkasan", "Permainan anak, family games, dan aktivitas kreatif.", ["ATV", "Sky Beach", "Family fun tracking", "Kids playground", "Board games"]],
  ["Petualangan Alam", "Tracking, aktivitas outdoor, dan eksplorasi alam.", ["Tracking", "Aktivitas outdoor", "Eksplorasi alam", "ATV"]],
  ["Belanja", "UMKM, produk lokal, dan merchandise.", ["UMKM", "Produk lokal", "Merchandise"]],
  ["Perayaan", "Panggung utama, countdown, dan perayaan Tahun Baru.", ["Panggung utama", "Countdown", "Perayaan Tahun Baru"]],
];

// Usulan isi baru dipilih lewat query: ?opsi=a atau ?opsi=b (lihat OpsiIsi.tsx). Tanpa query, isi lama.
export default async function NegoroAone({ searchParams }: { searchParams: Promise<{ [key: string]: string | string[] | undefined }> }) {
  const [s, used, q] = await Promise.all([getSettings(), terpakai(), searchParams]);
  const opsi = bacaOpsi(q.opsi);
  const mulai = opsi ? hariPertama(s.tanggalNegoro) : null;
  const tiket = pilihanAcara(s, "negoro");
  const zona = s.zonaNegoro.map((z) => z.nama);
  const zonaStiker = (d: string) => zona.some((z) => z.toLowerCase() === d.toLowerCase());
  const presale = s.presaleNegoro && s.diskonNegoro > 0;
  return (
    <Shell site="negoro">
      <section className="ng-hero">
        <div className="ng-hero-in">
          <div className="ng-pil">
            <img src="/negoro/img/aone-trawas-putih.svg" alt="A-One Trawas" className="ng-hero-logo" width={200} height={149} />
            <h1 style={{ margin: 0 }}><img src="/negoro/img/judul.png" alt="Negoro A One" className="ng-judul" width={1600} height={411} /></h1>
            <img src="/negoro/img/lencana.png" alt="" width={56} height={56} style={{ margin: "clamp(8px,1.4vw,16px) auto 0", width: "clamp(40px,4vw,56px)", height: "auto" }} />
            <p className="ng-tag">Dolan, Mangan, Nginep,<br />Seneng Bareng</p>
            <p className="ng-sub">Perayaan Tahun Baru di A-One Trawas. Satu destinasi untuk keluarga, teman, dan pasangan, dari 30 Desember 2026 sampai 1 Januari 2027.</p>
            {mulai && <HitungMundur target={mulai.iso} label={mulai.label} />}
            <div className="cta"><Link href="/beli" className="btn r lg">Beli tiket{presale ? `, hemat ${s.diskonNegoro}%` : ""} <Icon name="arrow" size={18} /></Link><Link href="#jadwal" className="btn w lg">Lihat jadwal</Link></div>
          </div>
          <img src="/negoro/img/tangan-kiri.png" alt="" className="ng-tangan kiri" width={900} height={511} />
          <img src="/negoro/img/tangan-kanan.png" alt="" className="ng-tangan kanan" width={900} height={516} />
        </div>
      </section>
      <div className="ng-fakta">
        <div><p className="eb">Periode acara</p><b>{s.tanggalNegoro}</b></div>
        <div><p className="eb">Puncak perayaan</p><b>31 Desember 2026</b></div>
        <div><p className="eb">Lokasi</p><b>A-One Trawas, Mojokerto, Jawa Timur</b></div>
      </div>

      <section className="ng-sec" id="konsep">
        <div className="ng-pil">
          <Kepala judul="Konsep Acara" sub={<>Dolan ing NEGoro <span className="ng-nw">A-ONE</span></>} />
          <div className="ng-teks">
            <p>NEGoro A-ONE menggambarkan A-One sebagai sebuah dunia kecil dengan beragam pengalaman dalam satu kawasan.</p>
            <p>Pengunjung tidak hanya datang untuk menginap atau makan. Ada alam, kuliner, hiburan, petualangan, aktivitas keluarga, dan kebersamaan, semuanya tanpa harus pindah ke destinasi lain.</p>
            <p>Malam Tahun Baru menjadi momen pertama untuk mengenal NEGoro A-ONE sebagai identitas dan pengalaman baru A-One.</p>
          </div>
          <div className="ng-pesan"><p className="eb">Pesan utama</p><p>Satu destinasi untuk semua. Tempat keluarga, teman, pasangan, dan berbagai kalangan datang, menikmati pengalaman, dan merayakan kebersamaan.</p></div>
        </div>
      </section>

      <section className="ng-sec" id="jadwal">
        <div className="ng-pil">
          <Kepala judul="Periode Acara" sub="Tiga hari di A-One Trawas" />
          <div className="ng-hari">
            {JADWAL.map(([hari, tgl, isi, puncak]) => (
              <article key={tgl} className={puncak ? "puncak" : ""}><p className="eb">{hari}{puncak ? " · puncak acara" : ""}</p><h3>{tgl}</h3><ul>{isi.map((x) => <li key={x}>{x}</li>)}</ul></article>
            ))}
          </div>
          <p className="ng-catat">Paket utama: menginap selama 30 Desember 2026 sampai 1 Januari 2027, dengan puncak perayaan pada malam 31 Desember.</p>
        </div>
      </section>

      {opsi === "b" && <Rundown kegiatan={JADWAL[1][2]} />}

      <section className="ng-sec" id="distrik">
        <div className="ng-pil">
          <Kepala judul="Distrik" sub="Satu kawasan, banyak pengalaman" />
          <div className="ng-distrik">
            {DISTRIK.map(([nama, ket, item]) => (
              <article key={nama}>
                <h3>{nama}</h3><p className="ket">{ket}</p>
                <div className="ng-item">{item.map((x) => <span key={x}>{x}</span>)}</div>
                <div className="ng-stiker">{zonaStiker(nama) ? <span className="ya"><Matahari />Zona stiker lucky draw</span> : <span className="tidak">Bukan zona stiker</span>}</div>
              </article>
            ))}
          </div>
          <p className="ng-catat">Nama dan program distrik masih bisa menyesuaikan kondisi area dan kesiapan operasional.</p>
        </div>
      </section>

      {opsi === "b" && <PetaLayanan zona={zona} />}

      <section className="ng-sec" id="bintang">
        <div className="ng-pil">
          <div className="ng-bintang">
            <div className="ng-kepala" style={{ textAlign: "left" }}><h2>Meet the Stars</h2><p className="ng-caps">Bonanova Band</p><p style={{ marginTop: 14, maxWidth: 520 }}>Tampil di panggung utama NEGoro A-ONE. Penampil lain diumumkan bertahap.</p></div>
            <div className="ng-bulat"><b>Bonanova Band</b></div>
          </div>
        </div>
      </section>

      <section className="ng-sec" id="tiket">
        <div className="ng-pil">
          <Kepala judul="Ticket Details" sub={presale ? `Presale, hemat ${s.diskonNegoro}% untuk semua kategori` : "Pilih kategori tiket"} />
          <div className="ng-presale">
            {presale && <span className="pre">Presale online, hemat {s.diskonNegoro}%</span>}
            <span className="spot">On the spot, harga normal</span>
            <span className="hemat">Package, sudah termasuk menginap</span>
          </div>
          <div className="ng-tiket">
            {tiket.map((t, i) => {
              const sisa = Math.max(0, t.kuota - (used[t.id] ?? 0));
              return (
                <article key={t.id} className={`t${i % 4}`}>
                  <div className="kepala"><h3>{t.nama}</h3></div>
                  <div className="isi">
                    <p>{t.ket}</p>
                    <div className="harga">{t.normal && t.normal > t.harga && <s>{rupiah(t.normal)}</s>}<b>{rupiah(t.harga)}</b><span className="sisa">{sisa > 0 ? `Sisa ${sisa.toLocaleString("id-ID")} tiket` : "Habis"}</span></div>
                    {sisa > 0 ? <Link href={`/beli?k=${t.id}`} className="btn r full">Pilih {t.nama}</Link> : <span className="btn w full" aria-disabled="true">Habis</span>}
                  </div>
                </article>
              );
            })}
          </div>
          <div className="ng-denah"><img src="/negoro/img/denah.png" alt="Denah area: Festival di tengah, Silver di kedua sisi, VIP di depan panggung" width={760} height={789} /></div>
        </div>
      </section>

      {opsi === "b" && <PaketMenginap paket={tiket.find((t) => t.id === "negoro-package")} />}

      <section className="ng-sec" id="gelang">
        <div className="ng-pil">
          <Kepala judul="Gelang dan Stiker" sub={`Kumpulkan minimal ${MIN_ZONA} stiker untuk lucky draw`} />
          <ol className="ng-alur">
            <li><b>Daftar online</b><p>Pilih tiket, isi nama, WhatsApp, dan email, lalu bayar. E-ticket ber-QR dikirim ke email.</p></li>
            <li><b>Tukar jadi gelang</b><p>Tunjukkan e-ticket di Redemption Counter. Tiap tiket ditukar dengan satu gelang ber-QR.</p></li>
            <li><b>Masuk lewat gate</b><p>Gelang di-scan di gate masuk. Satu gelang hanya untuk satu kali masuk.</p></li>
            <li><b>Kumpulkan stiker</b><p>Ikuti aktivitas di tiap zona dan tempel stikernya di lingkaran pada gelang. Urutannya bebas.</p></li>
            <li><b>Lucky draw</b><p>Bawa gelang dengan minimal {MIN_ZONA} stiker dari zona berbeda ke Lucky Draw Counter.</p></li>
          </ol>
          <div className="ng-zona">{zona.map((z) => <span key={z}>{z}</span>)}</div>
          {opsi ? <AturanGelang /> : <p className="ng-catat">Jaga gelang sampai acara selesai. Gelang yang hilang tidak bisa diganti.</p>}
        </div>
      </section>

      {opsi === "b" && <InfoPengunjung />}

      {opsi && <AturanPengunjung />}

      {opsi ? <FaqKelompok kategori={tiket.map((t) => t.nama)} presale={presale} diskon={s.diskonNegoro} zona={zona} /> : (
        <section className="ng-sec ng-faq" id="faq">
          <h2>Tanya jawab</h2>
          {[
            ["Apa yang saya terima setelah membayar?", "E-ticket ber-QR untuk setiap pemegang tiket, dikirim ke email pemesan. Di lokasi, e-ticket ditukar dengan gelang di Redemption Counter. Gelang itulah tanda masuk selama acara."],
            ["Bisakah satu pesanan untuk beberapa orang?", "Bisa, sampai 20 tiket per pesanan. Tiap tiket punya kode sendiri dan ditukar dengan gelangnya masing-masing."],
            ["Apa beda harga presale dan on the spot?", presale ? `Selama presale, pembelian online hemat ${s.diskonNegoro}% untuk semua kategori. On the spot memakai harga normal.` : "Saat ini tiket dijual dengan harga normal."],
            ["Bagaimana cara ikut lucky draw?", `Masuk lewat gate dulu, lalu kumpulkan stiker dari minimal ${MIN_ZONA} zona berbeda. Datang ke Lucky Draw Counter dan tunjukkan gelang. Satu gelang hanya bisa didaftarkan sekali.`],
            ["Bagaimana kalau gelang hilang?", "Gelang yang hilang tidak bisa diganti dan tidak bisa dipakai masuk lagi. Simpan gelang di pergelangan tangan sampai acara selesai."],
          ].map(([q, a]) => <details key={q} className="faq"><summary><span>{q}</span><span>+</span></summary><p>{a}</p></details>)}
          <div style={{ textAlign: "center", marginTop: 26 }}><a href={waNegoro()} target="_blank" rel="noopener" className="btn wa lg"><WaIcon />Tanya lewat WhatsApp</a></div>
        </section>
      )}

      <section className="ng-sec ng-akhir">
        <div className="ng-pil" style={{ paddingBottom: "clamp(150px,19vw,260px)", position: "relative", overflow: "hidden" }}>
          <h2>Maturnuwun</h2>
          <p className="ng-caps">Sampai bertemu di NEGoro <span className="ng-nw">A-ONE</span></p>
          <div className="cta" style={{ display: "flex", flexWrap: "wrap", gap: 12, justifyContent: "center", marginTop: 26, position: "relative", zIndex: 3 }}><Link href="/beli" className="btn w lg">Beli tiket</Link><Link href="/cek-tiket" className="btn w lg">Cek e-ticket</Link></div>
          <img src="/negoro/img/tangan-kiri.png" alt="" className="ng-tangan kiri" width={900} height={511} />
          <img src="/negoro/img/tangan-kanan.png" alt="" className="ng-tangan kanan" width={900} height={516} />
        </div>
      </section>
    </Shell>
  );
}
