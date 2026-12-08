// Satu aplikasi, lima situs. Tiap acara The Spirit of Majapahit punya domain sendiri; database, panel
// panitia, pembayaran, dan e-ticket dipakai bersama. Uji lokal memakai *.localhost (otomatis ke 127.0.0.1).
// negoro: Negoro Aone, acara Tahun Baru milik A-One Trawas dengan merek sendiri. Ikut database, panel, dan
// pembayaran bersama, tetapi tidak masuk menu silang atau daftar rangkaian The Spirit of Majapahit.
export type SiteKey = "payung" | "trail" | "konser" | "mj" | "negoro";
export type EventKey = Exclude<SiteKey, "payung">;

type Site = { host: string; dev: string; nama: string; singkat: string; tanggal: string; venue: string; ket: string; path: string };

export const SITES: Record<SiteKey, Site> = {
  payung: { host: "majapahit.dpro.events", dev: "localhost", nama: "The Spirit of Majapahit", singkat: "Beranda", tanggal: "2027", venue: "Aone Trawas", ket: "Rangkaian acara bertema Majapahit di Aone Trawas, kaki Gunung Penanggungan.", path: "/" },
  trail: { host: "trailrun-majapahit.dpro.events", dev: "trailrun.localhost", nama: "Majapahit Trail Run", singkat: "Trail Run", tanggal: "Minggu, 27 Juni 2027", venue: "Aone Trawas", ket: "Lari lintas alam di kaki Gunung Penanggungan.", path: "/acara" },
  konser: { host: "konser-majapahit.dpro.events", dev: "konser.localhost", nama: "Konser Majapahit", singkat: "Konser", tanggal: "Sabtu sampai Minggu, 3 sampai 4 Juli 2027", venue: "Aone Trawas", ket: "Dua hari musik dan budaya bertema Majapahit.", path: "/konser" },
  mj: { host: "musicaljourney-majapahit.dpro.events", dev: "musicaljourney.localhost", nama: "Musical Journey", singkat: "Musical Journey", tanggal: "Tanggal diumumkan", venue: "Aone Trawas", ket: "Perjalanan musik bertema Majapahit.", path: "/musical-journey" },
  // Tanggal di sini cadangan; yang tampil di situs dan e-ticket diambil dari pengaturan (tanggalNegoro).
  negoro: { host: "negoroaone.dpro.events", dev: "negoroaone.localhost", nama: "Negoro Aone", singkat: "Negoro Aone", tanggal: "30 Desember 2026 sampai 1 Januari 2027", venue: "A-One Trawas", ket: "Dolan, Mangan, Nginep, Seneng Bareng.", path: "/negoro-aone" },
};

export const EVENT_KEYS: EventKey[] = ["trail", "konser", "mj", "negoro"];
const DEV = process.env.NEXT_PUBLIC_DEV_HOSTS === "1";
const PORT = process.env.NEXT_PUBLIC_DEV_PORT || "3077";

// Alamat dasar tiap situs, dipakai untuk menu silang dan tautan di email.
export const siteBase = (k: SiteKey) => (DEV ? `http://${SITES[k].dev}:${PORT}` : `https://${SITES[k].host}`);
export const isEvent = (v: string): v is EventKey => (EVENT_KEYS as string[]).includes(v);

// Situs dari header host (domain produksi atau *.localhost saat uji). Null kalau host tidak dikenal.
export function situsDariHost(host: string | null | undefined): SiteKey | null {
  const h = (host ?? "").toLowerCase().replace(/:\d+$/, "");
  return (Object.keys(SITES) as SiteKey[]).find((k) => SITES[k].host === h || SITES[k].dev === h) ?? null;
}
