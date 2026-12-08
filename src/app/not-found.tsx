import Shell from "@/components/Shell";
import { headers } from "next/headers";
import ErrorView from "@/components/ErrorView";
import { situsDariHost } from "@/lib/sites";

export const metadata = { title: "Halaman tidak ditemukan", robots: { index: false } };

export default async function NotFound() {
  // Di domain Negoro Aone halaman 404 memakai kerangka dan kontak Negoro.
  const negoro = situsDariHost((await headers()).get("host")) === "negoro";
  return <Shell site={negoro ? "negoro" : "trail"} wa={false}><ErrorView negoro={negoro} code="404" title={<>Halaman <span className="it">tidak ditemukan.</span></>} text="Alamat ini tidak tersedia, atau tiketnya belum lunas. Coba cari lewat menu Cek tiket ya." /></Shell>;
}
