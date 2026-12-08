"use client";
import { useCallback, useState } from "react";
import Kamera, { api, getar, Manual, StasiunHead } from "@/components/negoro/Kamera";

type Tiket = { code: string; name: string; category: string; wristband: { qr: string; status: string; at: string | null; by: string | null } | null };
type Pesanan = { code: string; event: string; negoro: boolean; status: string; buyerName: string; buyerPhone: string; buyerEmail: string; fokus: string | null; tickets: Tiket[]; items: { id: string; label: string; picked: boolean }[] };
type Hasil = { ok: boolean; teks: string; sub?: string };

const BAYAR: Record<string, [string, string]> = { PAID: ["ok", "PAID"], PENDING: ["warn", "PENDING"], VERIFY: ["warn", "PENDING, bukti dicek"], EXPIRED: ["bad", "FAILED, kedaluwarsa"], REJECTED: ["bad", "FAILED, bukti ditolak"] };
// Kode MJP-... adalah e-ticket atau kode pesanan; selain itu dianggap QR gelang.
const kodeTiket = (c: string) => /^MJP-/i.test(c.trim());

// Redemption Counter: cari pesanan, pilih tiket, scan QR gelang, konfirmasi.
export default function TukarClient({ who, home }: { who: string; home: boolean }) {
  const [pesanan, setPesanan] = useState<Pesanan | null>(null);
  const [pilih, setPilih] = useState<string | null>(null);
  const [qr, setQr] = useState("");
  const [hasil, setHasil] = useState<Hasil | null>(null);
  const [busy, setBusy] = useState(false);
  const [n, setN] = useState(0);

  const bisaTukar = (p: Pesanan, t: Tiket) => p.negoro && p.status === "PAID" && !t.wristband;
  const cari = useCallback(async (q: string, setelah?: string) => {
    setBusy(true);
    const r = await api<Pesanan>(`/api/mjpadmin/negoro/tukar?q=${encodeURIComponent(q)}`);
    setBusy(false);
    if (!r.ok) { getar(false); setPesanan(null); setPilih(null); setQr(""); return setHasil({ ok: false, teks: "Tidak ditemukan", sub: r.d.error }); }
    const p = r.d;
    setPesanan(p); setQr("");
    if (!setelah) setHasil(null);
    // Tiket yang di-scan (atau tiket berikutnya yang belum ditukar) langsung terpilih.
    const target = p.tickets.find((t) => t.code === p.fokus && bisaTukar(p, t)) ?? p.tickets.find((t) => bisaTukar(p, t));
    setPilih(target?.code ?? null);
    getar(p.negoro && p.status === "PAID");
  }, []);

  const onCode = useCallback((c: string) => {
    if (busy) { getar(false); return setHasil({ ok: false, teks: "Tunggu sebentar", sub: "Layar masih memproses scan sebelumnya. Scan ulang sesudah ini." }); }
    if (kodeTiket(c)) return void cari(c);
    if (!pesanan || !pilih) { getar(false); return setHasil({ ok: false, teks: "Cari pesanan dulu", sub: "Scan QR e-ticket atau ketik kode registrasi, lalu pilih tiket sebelum scan gelang." }); }
    getar(true); setHasil(null); setQr(c.trim().toUpperCase());
  }, [busy, cari, pesanan, pilih]);

  async function konfirmasi() {
    if (!pesanan || !pilih || !qr) return;
    setBusy(true);
    const r = await api<{ ok: boolean; alasan?: string; qr?: string; name?: string }>("/api/mjpadmin/negoro/tukar", { ticket: pilih, qr });
    // Daftar tiket dimuat ulang dulu, baru hasil ditampilkan. Kalau urutannya terbalik,
    // petugas sempat scan gelang berikutnya saat layar masih sibuk dan scan itu hilang.
    await cari(pesanan.code, "pertahankan");
    if (r.d.ok) { getar(true); setN((x) => x + 1); setHasil({ ok: true, teks: "Berhasil ditukar", sub: `${r.d.name} · ${pilih} → gelang ${r.d.qr}. Serahkan gelang ke pengunjung.` }); }
    else { getar(false); setHasil({ ok: false, teks: "Penukaran ditolak", sub: r.d.alasan ?? r.d.error }); }
  }
  async function serah(id: string) {
    const r = await api<{ ok: boolean }>("/api/mjpadmin/negoro/tukar", { addon: id });
    if (r.ok && pesanan) await cari(pesanan.code, "pertahankan");
  }

  const tiketDipilih = pesanan?.tickets.find((t) => t.code === pilih);
  const langkah = !pesanan ? "Scan QR e-ticket pengunjung" : pilih && !qr ? "Scan QR pada gelang" : "Scan QR e-ticket lain atau gelang";
  return (
    <div className="scan st">
      <StasiunHead judul="Penukaran gelang" who={who} home={home} />
      <Kamera onCode={onCode} petunjuk={langkah} />
      <Manual onCode={onCode} placeholder="Kode pesanan, tiket, atau gelang" label="Kode pesanan, kode tiket, atau QR gelang" />

      {hasil && <div className={`st-hasil ${hasil.ok ? "ok" : "bad"}`} role="status"><b>{hasil.teks}</b>{hasil.sub && <p>{hasil.sub}</p>}</div>}

      {pesanan && (
        <div className="st-kartu">
          <div className="between" style={{ alignItems: "center", gap: 8 }}>
            <span className="mono small">{pesanan.code}</span>
            <span className={`st-tag ${BAYAR[pesanan.status]?.[0] ?? "bad"}`}>{BAYAR[pesanan.status]?.[1] ?? pesanan.status}</span>
          </div>
          <p className="st-nama">{pesanan.buyerName}</p>
          <p className="muted small">{pesanan.buyerPhone} · {pesanan.buyerEmail}</p>
          {!pesanan.negoro && <p className="st-warn bad">Bukan pesanan Negoro Aone. Tiket acara lain tidak ditukar dengan gelang.</p>}
          {pesanan.negoro && pesanan.status !== "PAID" && <p className="st-warn bad">Pembayaran belum lunas. Tiket belum bisa ditukar.</p>}
          <p className="eb" style={{ marginTop: 16 }}>Tiket di pesanan ini ({pesanan.tickets.length})</p>
          <div className="st-tiket">
            {pesanan.tickets.map((t) => {
              const boleh = bisaTukar(pesanan, t);
              return (
                <label key={t.code} className={`${pilih === t.code ? "on" : ""}${boleh ? "" : " mati"}`}>
                  <input type="radio" name="tiket" checked={pilih === t.code} disabled={!boleh} onChange={() => { setPilih(t.code); setQr(""); setHasil(null); }} />
                  <span><b>{t.name}</b><small>{t.category} · <span className="mono">{t.code}</span></small></span>
                  {t.wristband ? <span className="st-tag ok">REDEEMED<br /><span className="mono">{t.wristband.qr}</span>{t.wristband.status === "VOID" ? " · VOID" : ""}</span> : <span className="st-tag g">Belum</span>}
                </label>
              );
            })}
          </div>
          {pesanan.items.length > 0 && (
            <>
              <p className="eb" style={{ marginTop: 16 }}>Add on pesanan</p>
              {pesanan.items.map((i) => <div key={i.id} className="between st-addon"><span>{i.label}</span>{i.picked ? <span className="st-tag ok">Diserahkan</span> : <button className="btn w sm" disabled={pesanan.status !== "PAID" || !pesanan.negoro} onClick={() => serah(i.id)}>Serahkan</button>}</div>)}
            </>
          )}
          {tiketDipilih && (
            <div className="st-konfirmasi">
              <p className="eb">Konfirmasi</p>
              <p><b>{tiketDipilih.name}</b> <span className="mono small">{tiketDipilih.code}</span></p>
              <p>Gelang: {qr ? <b className="mono">{qr}</b> : <span className="muted">scan QR gelang</span>}</p>
              <button className="btn r full lg" style={{ marginTop: 12 }} disabled={!qr || busy} onClick={konfirmasi}>{busy ? "Menyimpan..." : "Konfirmasi tukar"}</button>
            </div>
          )}
        </div>
      )}
      <p className="st-sesi">Sesi ini: {n} gelang ditukar</p>
    </div>
  );
}
