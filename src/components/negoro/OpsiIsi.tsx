import Link from "next/link";
import { WaIcon } from "@/components/Icon";
import { MIN_ZONA } from "@/lib/negoro";
import { waNegoro } from "@/lib/negoro-kontak";
import { EMAIL, WA_TAMPIL } from "@/lib/kontak";

// Usulan isi baru situs Negoro (brief opsi isi, 8 Des 2026). Dipilih lewat query di beranda:
//   ?opsi=a  aman tanpa data klien: hitung mundur, aturan gelang, aturan pengunjung, tanya jawab berkelompok.
//   ?opsi=b  semua isi Opsi A ditambah rundown, peta dan titik layanan, paket menginap, info pengunjung
//            dengan keadaan "segera diumumkan" sampai data dari A-One datang.
// Tanpa query, beranda tampil seperti sebelumnya. Semua jawaban di sini hanya dari alur yang sudah berjalan di sistem
// (src/lib/negoro.ts, src/lib/registration.ts). Jangan menambah fakta tentang A-One Trawas, harga, jam, atau hadiah.

export type Opsi = "a" | "b";
export const bacaOpsi = (v: string | string[] | undefined): Opsi | null => (v === "a" || v === "b" ? v : null);

const BULAN = ["januari", "februari", "maret", "april", "mei", "juni", "juli", "agustus", "september", "oktober", "november", "desember"];

// Tanggal pertama dari teks pengaturan ("30 Desember 2026 sampai 1 Januari 2027") jadi pukul 00.00 WIB.
export function hariPertama(teks: string): { iso: string; label: string } | null {
  const m = /(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})/.exec(teks);
  const b = m ? BULAN.indexOf(m[2].toLowerCase()) : -1;
  if (!m || b < 0) return null;
  return { iso: `${m[3]}-${String(b + 1).padStart(2, "0")}-${m[1].padStart(2, "0")}T00:00:00+07:00`, label: `${m[1]} ${m[2]} ${m[3]}` };
}

export function Matahari() {
  return <svg className="ng-matahari" viewBox="0 0 24 24" aria-hidden="true"><g fill="currentColor"><circle cx="12" cy="12" r="5" />{Array.from({ length: 12 }, (_, i) => <path key={i} d="M12 0.5 13.2 6 10.8 6Z" transform={`rotate(${i * 30} 12 12)`} />)}</g></svg>;
}

export function Kepala({ judul, sub }: { judul: string; sub: React.ReactNode }) {
  return <div className="ng-kepala"><h2>{judul}</h2><p className="ng-caps">{sub}</p></div>;
}

const Menyusul = ({ teks = "Segera diumumkan" }: { teks?: string }) => <span className="ng-menyusul"><Matahari />{teks}</span>;

// ===== Opsi A =====

// Aturan gelang. Semua butir sesuai alur di sistem: tukar (satu tiket satu gelang), gate (sekali scan),
// stiker zona, lucky draw (sudah check-in, minimal MIN_ZONA zona, sekali daftar), gelang hilang tidak diganti.
// Menunggu konfirmasi panitia, sengaja belum ditulis: penggantian gelang rusak, aturan keluar dan masuk ulang area.
export function AturanGelang() {
  const butir: [string, string][] = [
    ["Satu tiket, satu gelang", "Tiap tiket yang sudah lunas ditukar dengan satu gelang di Redemption Counter. Tiket yang sudah ditukar tidak bisa ditukar lagi."],
    ["Terhubung ke nama pemegang", "Gelang tercatat atas tiket dan nama pemegang tiket yang diisi saat membeli."],
    ["Sekali scan di gate", "Gelang di-scan di gate masuk. Satu gelang hanya untuk satu kali masuk, scan berikutnya ditolak."],
    ["Pakai sampai acara selesai", "Simpan gelang di pergelangan tangan selama acara. Gelang itulah tanda masuk Anda."],
    ["Hilang tidak diganti", "Gelang yang hilang tidak bisa diganti dan tidak bisa dipakai masuk lagi."],
    ["Tempat stiker zona", "Stiker dari tiap zona ditempel di lingkaran pada gelang. Urutan zonanya bebas."],
    ["Syarat lucky draw", `Gelang yang sudah masuk lewat gate dan punya stiker dari minimal ${MIN_ZONA} zona berbeda bisa didaftarkan lucky draw satu kali.`],
  ];
  return (
    <div className="ng-aturan" id="aturan-gelang">
      <h3>Aturan gelang</h3>
      <ol>{butir.map(([j, k]) => <li key={j}><b>{j}</b><p>{k}</p></li>)}</ol>
    </div>
  );
}

// Syarat tiket umum dan barang terlarang. Butir syarat diambil dari alur pembelian dan penukaran yang sudah berjalan.
export function AturanPengunjung() {
  const syarat = [
    "Tiket dibeli lewat situs ini. Tiap tiket memuat nama pemegang dan kode QR sendiri.",
    "Satu pesanan berisi paling banyak 20 tiket.",
    "Pesanan yang belum dibayar dalam 24 jam kedaluwarsa dan tiketnya dilepas.",
    "E-ticket ber-QR dikirim ke email pemesan setelah pembayaran lunas.",
    "Hanya tiket yang sudah lunas yang bisa ditukar dengan gelang di Redemption Counter.",
    "Rahasiakan QR e-ticket. Tiket yang sudah ditukar oleh siapa pun tidak bisa ditukar lagi.",
    "Gelang adalah tanda masuk, berlaku untuk satu kali scan di gate, dan tidak diganti kalau hilang.",
    // Menunggu konfirmasi panitia (jangan diisi sebelum ada keputusan A-One):
    // - refund, pembatalan, dan acara saat cuaca buruk
    // - pemindahtanganan tiket atau ganti nama pemegang
  ];
  const larangan = [
    "Senjata api, senjata tajam, dan benda lain yang bisa melukai",
    "Narkoba dan obat terlarang",
    "Petasan, kembang api pribadi, dan bahan mudah terbakar",
    "Drone",
    // Menunggu konfirmasi panitia (kawasan resort punya kuliner sendiri, jadi aturannya harus dari A-One):
    // - makanan dan minuman dari luar
    // - hewan peliharaan
  ];
  return (
    <section className="ng-sec ng-polos" id="aturan">
      <h2>Aturan pengunjung</h2>
      <p className="ng-polos-sub">Baca sebelum datang ke NEGoro <span className="ng-nw">A-ONE</span></p>
      <div className="ng-dua">
        <article className="ng-kartu">
          <p className="eb">Syarat tiket</p>
          <ol className="ng-nomor">{syarat.map((x) => <li key={x}>{x}</li>)}</ol>
        </article>
        <article className="ng-kartu">
          <p className="eb">Dilarang dibawa masuk</p>
          <ul className="ng-larang">{larangan.map((x) => <li key={x}>{x}</li>)}</ul>
        </article>
      </div>
    </section>
  );
}

// Tanya jawab berkelompok. Jawaban hanya dari alur di sistem dan kontak panitia yang sudah dipakai di situs.
export function FaqKelompok({ kategori, presale, diskon, zona }: { kategori: string[]; presale: boolean; diskon: number; zona: string[] }) {
  const daftar = (x: string[]) => (x.length > 1 ? `${x.slice(0, -1).join(", ")}, dan ${x[x.length - 1]}` : x.join(""));
  const kelompok: [string, string, [string, string][]][] = [
    ["tiket", "Tiket dan pembayaran", [
      ["Di mana saya bisa membeli tiket?", `Online lewat situs ini, tombol Beli tiket. ${presale ? `Selama presale, pembelian online hemat ${diskon}%. ` : ""}Pembelian on the spot memakai harga normal.`],
      ["Kategori tiket apa saja yang tersedia?", `${daftar(kategori)}. Isi dan harga tiap kategori ada di bagian Tiket.`],
      ["Bisakah satu pesanan untuk beberapa orang?", "Bisa, sampai 20 tiket per pesanan. Isi nama pemegang untuk tiap tiket. Tiap tiket punya kode sendiri dan ditukar dengan gelangnya masing-masing."],
      ["Berapa lama batas waktu pembayaran?", "24 jam sejak pesanan dibuat. Lewat dari itu pesanan kedaluwarsa dan tiketnya dilepas untuk pembeli lain."],
      ["Apa yang saya terima setelah membayar?", "E-ticket ber-QR untuk setiap pemegang tiket, dikirim ke email pemesan. Di lokasi, e-ticket ditukar dengan gelang di Redemption Counter."],
      ["E-ticket tidak ada di email saya. Bagaimana?", "Cek folder spam dulu. Anda juga bisa membuka halaman Cek tiket dan memasukkan kode tiket, kode pesanan, atau email yang dipakai saat membeli."],
    ]],
    ["gelang", "Gelang dan masuk", [
      ["Di mana e-ticket ditukar dengan gelang?", "Di Redemption Counter. Tunjukkan QR e-ticket atau kode pesanan Anda, lalu petugas memasangkan satu gelang ber-QR untuk tiap tiket."],
      ["Apakah e-ticket bisa langsung dipakai masuk?", "Belum. E-ticket ditukar dulu dengan gelang. Yang di-scan di gate masuk adalah gelang."],
      ["Apakah gelang bisa dipakai masuk berkali-kali?", "Tidak. Satu gelang hanya untuk satu kali masuk. Scan kedua di gate akan ditolak."],
      ["Bagaimana kalau gelang hilang?", "Gelang yang hilang tidak bisa diganti dan tidak bisa dipakai masuk lagi. Simpan gelang di pergelangan tangan sampai acara selesai."],
    ]],
    ["lucky", "Lucky draw", [
      ["Bagaimana cara ikut lucky draw?", `Masuk lewat gate dulu, lalu kumpulkan stiker dari minimal ${MIN_ZONA} zona berbeda. Datang ke Lucky Draw Counter dan tunjukkan gelang Anda.`],
      ["Zona mana saja yang memberi stiker?", `${daftar(zona)}. Ikuti aktivitas di tiap zona untuk mendapat stikernya.`],
      ["Berapa kali satu gelang bisa didaftarkan?", "Satu kali. Gelang yang sudah terdaftar tidak bisa didaftarkan lagi."],
      ["Apa hadiahnya dan kapan diundi?", "Hadiah dan waktu pengundian diumumkan oleh panitia."],
    ]],
    ["lokasi", "Di lokasi", [
      ["Apa yang perlu saya bawa?", "E-ticket ber-QR, di layar HP atau dicetak, untuk ditukar dengan gelang di Redemption Counter."],
      ["Barang apa yang tidak boleh dibawa?", "Senjata, narkoba, petasan dan kembang api pribadi, serta drone. Daftar lengkapnya ada di bagian Aturan pengunjung."],
      ["Bagaimana menghubungi panitia?", `Lewat WhatsApp ${WA_TAMPIL} atau email ${EMAIL}.`],
    ]],
  ];
  return (
    <section className="ng-sec ng-faq" id="faq">
      <h2>Tanya jawab</h2>
      <nav className="ng-faq-nav" aria-label="Kelompok tanya jawab">{kelompok.map(([id, judul]) => <a key={id} href={`#faq-${id}`}>{judul}</a>)}</nav>
      {kelompok.map(([id, judul, isi]) => (
        <div key={id} id={`faq-${id}`} className="ng-faq-grup">
          <h3>{judul}</h3>
          {isi.map(([q, a]) => <details key={q} className="faq"><summary><span>{q}</span><span>+</span></summary><p>{a}</p></details>)}
        </div>
      ))}
      <div style={{ textAlign: "center", marginTop: 26 }}><a href={waNegoro()} target="_blank" rel="noopener" className="btn wa lg"><WaIcon />Tanya lewat WhatsApp</a></div>
    </section>
  );
}

// ===== Opsi B: bagian yang datanya menyusul dari A-One =====
// Semua bagian di bawah hanya memuat fakta yang sudah ada di situs (lokasi, tanggal, isi jadwal, distrik, zona,
// kelas tiket Package). Yang belum ada datanya tampil sebagai daftar "segera diumumkan", tanpa jam, alamat, atau
// rute karangan. Ganti daftar itu dengan data resmi begitu A-One mengirimnya.

const Tunggu = ({ isi }: { isi: string[] }) => <ul className="ng-tunggu">{isi.map((x) => <li key={x}>{x}</li>)}</ul>;

// Rundown 31 Desember: urutan kegiatan dari jadwal yang sudah ada, jamnya menyusul. Satu-satunya jam yang ditulis
// adalah 00.00 untuk pergantian tahun.
export function Rundown({ kegiatan }: { kegiatan: string[] }) {
  return (
    <section className="ng-sec ng-polos" id="rundown">
      <h2>Rundown</h2>
      <p className="ng-polos-sub">Kamis, 31 Desember 2026 · malam puncak</p>
      <div className="ng-kartu ng-rundown">
        <ol>
          {kegiatan.map((x) => <li key={x}><span className="ng-menyusul"><Matahari />Jam menyusul</span><b>{x}</b></li>)}
          <li className="puncak"><span className="ng-jam">00.00</span><b>Pergantian tahun 2026 ke 2027</b></li>
        </ol>
        <p className="ng-rundown-catat">Jam tiap kegiatan, termasuk rundown 30 Desember dan 1 Januari, segera diumumkan di halaman ini.</p>
      </div>
    </section>
  );
}

// Peta area dan titik layanan. denah.png adalah denah area penonton di depan panggung (Festival, Silver, VIP),
// bukan peta kawasan, jadi tidak dipakai di sini. Fungsi tiap titik dari alur sistem, posisinya menunggu peta resmi.
export function PetaLayanan({ zona }: { zona: string[] }) {
  const titik: [string, string][] = [
    ["Gate masuk", "Gelang di-scan untuk masuk area acara. Satu gelang untuk satu kali masuk."],
    ["Redemption Counter", "Tempat menukar e-ticket dengan gelang, satu gelang untuk tiap tiket."],
    ["Lucky Draw Counter", `Tempat mendaftarkan gelang berstiker minimal ${MIN_ZONA} zona untuk lucky draw.`],
    ["Panggung utama", "Di distrik Perayaan, tempat countdown dan perayaan Tahun Baru."],
  ];
  return (
    <section className="ng-sec" id="peta">
      <div className="ng-pil">
        <Kepala judul="Peta Area" sub="Titik layanan di NEGoro A-ONE" />
        <div className="ng-peta">
          <div className="ng-peta-tunggu">
            <div>
              <img src="/negoro/img/lencana.png" alt="" width={64} height={64} />
              <h3>Peta area segera diumumkan</h3>
              <p>Peta resmi kawasan, posisi gate, counter, dan tiap distrik dipasang di sini menjelang acara.</p>
            </div>
          </div>
          <div className="ng-layanan">
            {titik.map(([j, k]) => <article key={j}><h3>{j}</h3><p>{k}</p><Menyusul teks="Posisi menyusul" /></article>)}
            <article className="lebar"><h3>{zona.length} zona stiker</h3><p>Ikuti aktivitas di tiap zona dan tempel stikernya di gelang.</p><div className="ng-zona">{zona.map((z) => <span key={z}>{z}</span>)}</div></article>
          </div>
        </div>
      </div>
    </section>
  );
}

// Paket menginap: yang sudah pasti diambil dari kelas tiket Package dan jadwal (check-in 30 Des, check-out 1 Jan).
export function PaketMenginap({ paket }: { paket?: { id: string; nama: string; ket: string } }) {
  return (
    <section className="ng-sec ng-polos" id="menginap">
      <h2>Paket menginap</h2>
      <p className="ng-polos-sub">{paket?.nama ?? "Package"}, menginap bersama tiket acara</p>
      <div className="ng-dua">
        <article className="ng-kartu">
          <p className="eb">Yang sudah pasti</p>
          <ul className="ng-pasti">
            <li>Menginap di A-One Trawas selama periode acara, 30 Desember 2026 sampai 1 Januari 2027.</li>
            <li>Sudah termasuk tiket acara NEGoro <span className="ng-nw">A-ONE</span>.</li>
            <li>Kedatangan dan check-in tamu pada 30 Desember, check-out pada 1 Januari.</li>
          </ul>
          {paket && <Link href={`/beli?k=${paket.id}`} className="btn r lg" style={{ marginTop: 22 }}>Pilih {paket.nama}</Link>}
        </article>
        <article className="ng-kartu">
          <Menyusul />
          <Tunggu isi={["Tipe kamar dan kapasitas tiap kamar", "Jam check-in dan check-out", "Isi paket selain tiket acara", "Ketentuan tambahan tamu"]} />
        </article>
      </div>
    </section>
  );
}

// Info pengunjung: lokasi (hanya nama kawasan yang sudah ada di situs), parkir dan shuttle, kebijakan anak.
export function InfoPengunjung() {
  const kartu: [string, React.ReactNode, string[]][] = [
    ["Lokasi", <>A-One Trawas, Mojokerto, Jawa Timur</>, ["Alamat lengkap dan titik Google Maps", "Rute dan perkiraan waktu tempuh"]],
    ["Parkir dan shuttle", <>Informasi kendaraan dan parkir</>, ["Lokasi dan tarif parkir", "Informasi shuttle dan jam operasinya"]],
    ["Anak dan usia", <>Acara untuk keluarga, teman, dan pasangan</>, ["Batas usia anak yang perlu tiket", "Aturan pendampingan anak"]],
  ];
  return (
    <section className="ng-sec" id="info">
      <div className="ng-pil">
        <Kepala judul="Info Pengunjung" sub="Lokasi, parkir, dan keluarga" />
        <div className="ng-info">
          {kartu.map(([j, f, isi]) => (
            <article key={j}>
              <h3>{j}</h3>
              <p className="fakta">{f}</p>
              <Tunggu isi={isi} />
              <Menyusul />
            </article>
          ))}
        </div>
        <p className="ng-catat">Sambil menunggu, tanyakan hal lain ke panitia lewat WhatsApp {WA_TAMPIL}.</p>
      </div>
    </section>
  );
}
