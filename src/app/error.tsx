"use client";
import { useEffect, useState } from "react";
import ErrorView from "@/components/ErrorView";
import { SITES } from "@/lib/sites";

// Error saat merender halaman (500). Detail teknis hanya di log server; pengguna melihat kode digest untuk dilaporkan.
export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  // Komponen klien tidak bisa membaca header host, jadi domain Negoro dikenali dari alamat browser sesudah tampil.
  const [negoro, setNegoro] = useState(false);
  useEffect(() => { setNegoro([SITES.negoro.host, SITES.negoro.dev].includes(location.hostname)); }, []);
  return (
    <main><ErrorView negoro={negoro} code="500" title={<>Terjadi <span className="it">gangguan.</span></>}
      text={`Server sedang terganggu. Coba lagi beberapa saat lagi ya.${error.digest ? ` Kode laporan: ${error.digest}` : ""}`}
      action={<button className="btn k" onClick={reset}>Coba lagi</button>} /></main>
  );
}
