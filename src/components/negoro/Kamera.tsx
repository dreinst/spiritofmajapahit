"use client";
import { useEffect, useRef, useState } from "react";
import jsQR from "jsqr";

// Pemindai QR kamera untuk layar stasiun Negoro Aone (pola sama dengan ScanClient). Kode yang sama
// diabaikan selama 3 detik supaya gelang yang masih di depan kamera tidak terbaca berulang.
export default function Kamera({ onCode, petunjuk }: { onCode: (code: string) => void; petunjuk: string }) {
  const video = useRef<HTMLVideoElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const cb = useRef(onCode);
  const last = useRef({ code: "", t: 0 });
  const [cam, setCam] = useState<"off" | "on" | "denied">("off");
  useEffect(() => { cb.current = onCode; }, [onCode]);
  useEffect(() => {
    let stream: MediaStream | null = null, raf = 0, t = 0, stop = false;
    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
        if (stop || !video.current) { stream.getTracks().forEach((x) => x.stop()); return; }
        video.current.srcObject = stream; await video.current.play(); setCam("on");
        const tick = (now: number) => {
          // 8 kali per detik supaya HP petugas tidak panas.
          if (now - t > 125) {
            t = now;
            const v = video.current, c = canvas.current;
            if (v && c && v.videoWidth) {
              const w = 480, h = Math.round((v.videoHeight / v.videoWidth) * w);
              c.width = w; c.height = h;
              const ctx = c.getContext("2d", { willReadFrequently: true })!;
              ctx.drawImage(v, 0, 0, w, h);
              const q = jsQR(ctx.getImageData(0, 0, w, h).data, w, h, { inversionAttempts: "dontInvert" });
              const code = q?.data?.trim();
              if (code && (code !== last.current.code || now - last.current.t > 3000)) { last.current = { code, t: now }; cb.current(code); }
              else if (code) last.current.t = now;
            }
          }
          raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
      } catch { setCam("denied"); }
    })();
    return () => { stop = true; cancelAnimationFrame(raf); stream?.getTracks().forEach((x) => x.stop()); };
  }, []);
  return (
    <>
      <div className={`vf st-vf${cam === "denied" ? " mati" : ""}`}>
        <video ref={video} playsInline muted style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", opacity: cam === "on" ? 0.9 : 0 }} />
        {cam !== "denied" && <div className="frame"><i /><i /><i /><i /><div className="line" /></div>}
        <p className="st-vf-ket">{cam === "denied" ? "Kamera tidak diizinkan atau tidak ada. Pakai kolom manual di bawah." : petunjuk}</p>
      </div>
      <canvas ref={canvas} hidden />
    </>
  );
}

// Kolom manual untuk alat scanner USB (mengetik lalu Enter) atau saat kamera mati.
export function Manual({ onCode, placeholder, label }: { onCode: (code: string) => void; placeholder: string; label: string }) {
  const [v, setV] = useState("");
  const ref = useRef<HTMLInputElement>(null);
  // Fokus otomatis hanya di perangkat berpenunjuk (laptop + scanner USB), supaya keyboard HP tidak muncul sendiri.
  useEffect(() => { if (matchMedia("(pointer: fine)").matches) ref.current?.focus(); }, []);
  return (
    <form onSubmit={(e) => { e.preventDefault(); if (v.trim()) { onCode(v.trim()); setV(""); } }} className="st-manual">
      <input ref={ref} value={v} onChange={(e) => setV(e.target.value)} placeholder={placeholder} className="input" aria-label={label} autoCapitalize="characters" autoComplete="off" spellCheck={false} />
      <button className="btn w">Cek</button>
    </form>
  );
}

export function StasiunHead({ judul, who, home }: { judul: string; who: string; home: boolean }) {
  return (
    <div className="st-head">
      <div><b className="disp">{judul}</b><p className="mono">{who}</p></div>
      <div className="row" style={{ gap: 6, flexWrap: "nowrap" }}>
        <a href={home ? "/mjpadmin" : "/mjpadmin/stasiun"} className="pill st-pill">{home ? "Dashboard" : "Stasiun"}</a>
        <form action="/mjpadmin/keluar" method="post"><button className="pill st-pill">Keluar</button></form>
      </div>
    </div>
  );
}

export async function api<T>(url: string, body?: unknown): Promise<{ ok: boolean; status: number; d: T & { error?: string } }> {
  const r = await fetch(url, body === undefined ? { cache: "no-store" } : { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  if (r.status === 403) { location.href = "/mjpadmin/login"; }
  const d = await r.json().catch(() => ({ error: "Respons server tidak terbaca" }));
  return { ok: r.ok, status: r.status, d };
}

export const getar = (ok: boolean) => navigator.vibrate?.(ok ? 80 : [60, 60, 60]);
