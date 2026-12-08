import Link from "next/link";
import { StasiunHead } from "@/components/negoro/Kamera";
import { requireAdmin, SCAN } from "@/lib/admin-auth";

export const metadata = { title: "Pilih stasiun" };

const STASIUN: [string, string, string][] = [
  ["/mjpadmin/tukar", "Penukaran gelang", "Redemption Counter Negoro Aone. Tukar e-ticket jadi gelang ber-QR."],
  ["/mjpadmin/gate", "Gate masuk", "Scan gelang pengunjung Negoro Aone di pintu masuk."],
  ["/mjpadmin/lucky", "Lucky draw", "Cek stiker zona dan daftarkan pengunjung ke undian."],
  ["/mjpadmin/scan", "Scan e-ticket", "Racepack, start, finish trail run dan pintu masuk acara lain."],
];

// Beranda petugas: pilih layar kerja di perangkat ini.
export default async function Stasiun() {
  const a = await requireAdmin(SCAN);
  return (
    <div className="scan st">
      <StasiunHead judul="Pilih stasiun" who={a.username} home={a.role !== "petugas"} />
      <div className="st-menu">
        {STASIUN.map(([h, j, k]) => <Link key={h} href={h}><b>{j}</b><span>{k}</span></Link>)}
      </div>
    </div>
  );
}
