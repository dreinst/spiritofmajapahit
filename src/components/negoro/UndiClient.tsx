"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

type Menang = { ok: true; name: string; qr: string; ticket: string; category: string; prize: string | null; at: string; calon: number } | { ok: false; alasan?: string; error?: string };

// Tombol undi dan tampilan pemenang besar. Pemenang dipilih di server (crypto.randomInt).
export default function UndiClient({ siap }: { siap: number }) {
  const router = useRouter();
  const [prize, setPrize] = useState("");
  const [busy, setBusy] = useState(false);
  const [m, setM] = useState<Menang | null>(null);
  async function undi() {
    setBusy(true); setM(null);
    const r = await fetch("/api/mjpadmin/negoro/undi", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ prize }) });
    if (r.status === 403) { location.href = "/mjpadmin/login"; return; }
    const d = (await r.json().catch(() => ({ ok: false, error: "Respons tidak terbaca" }))) as Menang;
    setBusy(false); setM(d); router.refresh();
  }
  return (
    <div className="card undi">
      <div className="row" style={{ gap: 10, alignItems: "end" }}>
        <label className="field" style={{ flex: "1 1 260px" }}><span className="lbl">Hadiah (opsional)</span><input className="input" value={prize} onChange={(e) => setPrize(e.target.value)} maxLength={120} placeholder="Contoh: Voucher menginap 1 malam" /></label>
        <button className="btn r lg" onClick={undi} disabled={busy || siap === 0}>{busy ? "Mengundi..." : "Undi sekarang"}</button>
      </div>
      <p className="muted small" style={{ marginTop: 8 }}>{siap} peserta siap diundi. Pemenang tidak ikut undian berikutnya.</p>
      {m && (m.ok ? (
        <div className="undi-menang" role="status">
          <p className="eb">Pemenang{m.prize ? ` · ${m.prize}` : ""}</p>
          <p className="nama">{m.name}</p>
          <p className="mono">{m.qr} · {m.ticket} · {m.category}</p>
          <p className="small">Dipilih dari {m.calon} peserta</p>
        </div>
      ) : <p className="err" style={{ marginTop: 12 }} role="alert">{m.alasan ?? m.error}</p>)}
    </div>
  );
}
