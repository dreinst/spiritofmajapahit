"use client";
import { useCallback, useState } from "react";
import Kamera, { api, getar, Manual, StasiunHead } from "@/components/negoro/Kamera";

type Info = { qr: string; name: string | null; ticket: string | null; category: string | null; status: string | null; checkinAt: string | null; checkinGate: string | null; lucky: { at: string; zones: string[]; status: string } | null; alasan?: string | null; ok?: boolean };
const jam = (s: string) => new Date(s).toLocaleString("id-ID", { timeZone: "Asia/Jakarta", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

// Lucky Draw Counter: scan gelang, cek identitas dan status, centang zona yang stikernya ada, daftar.
export default function LuckyClient({ who, home, zona, min }: { who: string; home: boolean; zona: { id: string; nama: string }[]; min: number }) {
  const [info, setInfo] = useState<Info | null>(null);
  const [zones, setZones] = useState<string[]>([]);
  const [hasil, setHasil] = useState<{ ok: boolean; teks: string; sub?: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [n, setN] = useState(0);

  const onCode = useCallback(async (qr: string) => {
    setBusy(true); setHasil(null); setZones([]);
    const r = await api<Info>(`/api/mjpadmin/negoro/lucky?qr=${encodeURIComponent(qr)}`);
    setBusy(false);
    if (!r.ok) { getar(false); setInfo(null); return setHasil({ ok: false, teks: "Gagal", sub: r.d.error }); }
    setInfo(r.d); getar(!r.d.alasan);
    if (r.d.alasan) setHasil({ ok: false, teks: "Tidak bisa didaftarkan", sub: r.d.alasan });
  }, []);

  async function daftar() {
    if (!info) return;
    setBusy(true);
    const r = await api<Info & { ok: boolean; alasan?: string }>("/api/mjpadmin/negoro/lucky", { qr: info.qr, zones });
    setBusy(false);
    if (r.d.ok) { getar(true); setN((x) => x + 1); setInfo(r.d); setHasil({ ok: true, teks: "Terdaftar lucky draw", sub: `${r.d.name} · ${zones.length} zona. Status REGISTERED.` }); }
    else { getar(false); setHasil({ ok: false, teks: "Registrasi ditolak", sub: r.d.alasan ?? r.d.error }); if (r.d.qr) setInfo(r.d); }
  }
  const toggle = (id: string) => setZones((z) => (z.includes(id) ? z.filter((x) => x !== id) : [...z, id]));
  const terbuka = info && !info.alasan && !info.lucky;
  return (
    <div className="scan st">
      <StasiunHead judul="Lucky draw" who={who} home={home} />
      <Kamera onCode={onCode} petunjuk="Periksa stiker dulu, lalu scan QR gelang" />
      <Manual onCode={onCode} placeholder="QR gelang, misalnya WB-8F92KX71" label="QR gelang manual" />
      {hasil && <div className={`st-hasil ${hasil.ok ? "ok" : "bad"}`} role="status"><b>{hasil.teks}</b>{hasil.sub && <p>{hasil.sub}</p>}</div>}
      {info && (
        <div className="st-kartu">
          <div className="between" style={{ alignItems: "center", gap: 8 }}><span className="mono small">{info.qr}</span><span className={`st-tag ${info.status === "ASSIGNED" ? "ok" : "bad"}`}>{info.status ?? "Tidak terdaftar"}</span></div>
          {info.name && <p className="st-nama">{info.name}</p>}
          {info.ticket && <p className="muted small">{info.category} · <span className="mono">{info.ticket}</span></p>}
          <div className="st-status">
            <span className={`st-tag ${info.checkinAt ? "ok" : "bad"}`}>{info.checkinAt ? `CHECKED IN ${jam(info.checkinAt)} · ${info.checkinGate}` : "Belum check-in"}</span>
            <span className={`st-tag ${info.lucky ? (info.lucky.status === "WINNER" ? "ok" : "warn") : "g"}`}>{info.lucky ? `Lucky draw ${info.lucky.status} · ${jam(info.lucky.at)}` : "Belum terdaftar lucky draw"}</span>
          </div>
          {info.lucky && <p className="muted small" style={{ marginTop: 8 }}>Zona: {info.lucky.zones.map((id) => zona.find((z) => z.id === id)?.nama ?? id).join(", ")}</p>}
          {terbuka && (
            <>
              <p className="eb" style={{ marginTop: 18 }}>Centang zona yang stikernya ada di gelang</p>
              <div className="st-zona">{zona.map((z) => <label key={z.id} className={zones.includes(z.id) ? "on" : ""}><input type="checkbox" checked={zones.includes(z.id)} onChange={() => toggle(z.id)} />{z.nama}</label>)}</div>
              <p className={`small ${zones.length >= min ? "" : "muted"}`} style={{ marginTop: 8 }}>{zones.length} dari {zona.length} zona dicentang, minimal {min}.</p>
              <button className="btn r full lg" style={{ marginTop: 12 }} disabled={busy || zones.length === 0} onClick={daftar}>{busy ? "Menyimpan..." : "Daftarkan lucky draw"}</button>
            </>
          )}
        </div>
      )}
      <p className="st-sesi">Sesi ini: {n} pengunjung terdaftar</p>
    </div>
  );
}
