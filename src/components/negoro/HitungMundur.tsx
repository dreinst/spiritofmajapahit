"use client";

import { useEffect, useState } from "react";

// Hitung mundur di hero menuju hari pertama acara (tanggal dari pengaturan, pukul 00.00 WIB).
// Angka baru diisi sesudah hidrasi supaya HTML server dan browser tidak berbeda. Sesudah lewat, bagian ini hilang.
export default function HitungMundur({ target, label }: { target: string; label: string }) {
  const [sisa, setSisa] = useState<number | null>(null);
  useEffect(() => {
    const t = new Date(target).getTime();
    const hitung = () => setSisa(t - Date.now());
    hitung();
    const id = setInterval(hitung, 1000);
    return () => clearInterval(id);
  }, [target]);
  if (sisa !== null && sisa <= 0) return null;
  const s = Math.max(0, Math.floor((sisa ?? 0) / 1000));
  const angka = sisa === null ? ["--", "--", "--", "--"] : [Math.floor(s / 86400), Math.floor(s / 3600) % 24, Math.floor(s / 60) % 60, s % 60].map((n) => String(n).padStart(2, "0"));
  return (
    <div className="ng-hitung" role="timer" aria-label={`Hitung mundur menuju ${label}`}>
      <p className="ng-hitung-judul">Menuju {label}</p>
      <div className="ng-hitung-kotak">
        {["Hari", "Jam", "Menit", "Detik"].map((x, i) => <div key={x}><b>{angka[i]}</b><span className="eb">{x}</span></div>)}
      </div>
    </div>
  );
}
