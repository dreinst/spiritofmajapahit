"use client";
import { useCallback, useEffect, useState } from "react";
import Kamera, { api, getar, Manual, StasiunHead } from "@/components/negoro/Kamera";

type Hasil = { hasil: "VALID" | "ALREADY" | "INVALID"; alasan?: string; qr: string; name?: string; ticket?: string; category?: string; at?: string; gate?: string };
const KEY = "negoro-gate";
const jam = (s: string) => new Date(s).toLocaleString("id-ID", { timeZone: "Asia/Jakarta", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", second: "2-digit" });

// Main Entrance Gate: gate dipilih sekali per perangkat (localStorage), lalu scan gelang berulang.
export default function GateClient({ who, home, gates }: { who: string; home: boolean; gates: string[] }) {
  const [gate, setGate] = useState<string | null>(null);
  const [siap, setSiap] = useState(false);
  const [h, setH] = useState<Hasil | null>(null);
  const [err, setErr] = useState("");
  const [n, setN] = useState({ valid: 0, ulang: 0, tolak: 0 });
  useEffect(() => { const g = localStorage.getItem(KEY); setGate(g && gates.includes(g) ? g : null); setSiap(true); }, [gates]);
  const pakai = (g: string | null) => { if (g) localStorage.setItem(KEY, g); else localStorage.removeItem(KEY); setGate(g); setH(null); };

  const onCode = useCallback(async (qr: string) => {
    if (!gate) return;
    setErr("");
    const r = await api<Hasil>("/api/mjpadmin/negoro/gate", { qr, gate });
    if (!r.ok) { getar(false); if (r.status === 400 && r.d.error?.includes("Gate")) pakai(null); return setErr(r.d.error ?? "Gagal"); }
    setH(r.d); getar(r.d.hasil === "VALID");
    setN((x) => ({ valid: x.valid + (r.d.hasil === "VALID" ? 1 : 0), ulang: x.ulang + (r.d.hasil === "ALREADY" ? 1 : 0), tolak: x.tolak + (r.d.hasil === "INVALID" ? 1 : 0) }));
  }, [gate]);

  if (!siap) return <div className="scan st" />;
  if (!gate) return (
    <div className="scan st">
      <StasiunHead judul="Gate masuk" who={who} home={home} />
      <div className="st-kartu">
        <p className="eb">Pilih gate perangkat ini</p>
        <p className="muted small" style={{ marginTop: 6 }}>Cukup sekali. Pilihan disimpan di perangkat ini sampai diganti.</p>
        <div className="st-pilihan">{gates.map((g) => <button key={g} className="btn w lg full" onClick={() => pakai(g)}>{g}</button>)}</div>
        {gates.length === 0 && <p className="st-warn bad">Belum ada gate di pengaturan. Minta superadmin mengisinya.</p>}
      </div>
    </div>
  );
  const kelas = h?.hasil === "VALID" ? "ok" : h?.hasil === "ALREADY" ? "warn" : "bad";
  return (
    <div className="scan st">
      <StasiunHead judul={`Gate · ${gate}`} who={who} home={home} />
      <Kamera onCode={onCode} petunjuk="Arahkan kamera ke QR gelang" />
      <Manual onCode={onCode} placeholder="QR gelang, misalnya WB-8F92KX71" label="QR gelang manual" />
      {err && <div className="st-hasil bad" role="alert"><b>Gagal</b><p>{err}</p></div>}
      {h && (
        <div key={`${h.qr}${n.valid}${n.ulang}${n.tolak}`} className={`st-hasil besar ${kelas}`} role="status">
          <b>{h.hasil === "VALID" ? "VALID, silakan masuk" : h.hasil === "ALREADY" ? "ALREADY CHECKED IN" : "INVALID"}</b>
          {h.name && <p className="st-nama">{h.name}</p>}
          <p className="mono">{h.qr}{h.category ? ` · ${h.category}` : ""}</p>
          {h.hasil === "ALREADY" && h.at && <p>Masuk pertama {jam(h.at)} lewat {h.gate}</p>}
          {h.hasil === "VALID" && h.at && <p>Tercatat {jam(h.at)}</p>}
          {h.hasil === "INVALID" && <p>{h.alasan}</p>}
        </div>
      )}
      <p className="st-sesi">Sesi ini: {n.valid} masuk · {n.ulang} scan ulang · {n.tolak} ditolak · <button className="lnk-u" onClick={() => pakai(null)}>Ganti gate</button></p>
    </div>
  );
}
