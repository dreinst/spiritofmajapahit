import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import { Anton, Geist, Geist_Mono, Instrument_Serif, Onest } from "next/font/google";
import "./globals.css";
import Reveal from "@/components/Reveal";
import { siteBase, situsDariHost } from "@/lib/sites";

const head = Anton({ subsets: ["latin"], weight: "400", variable: "--f-head", display: "swap", preload: false });
const body = Geist({ subsets: ["latin"], variable: "--f-body", display: "swap", preload: false });
const mono = Geist_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--f-mono", display: "swap" });
const serif = Instrument_Serif({ subsets: ["latin"], weight: "400", style: "italic", variable: "--f-serif", display: "swap" });
// Situs publik (kelas .lux) memakai huruf yang sama dengan beranda 3D: Onest untuk judul kapital dan teks,
// Instrument Serif miring untuk aksen. Panel panitia tetap memakai Anton dan Geist.
const onest = Onest({ subsets: ["latin"], variable: "--f-onest", display: "swap" });

const site = process.env.SITE_URL || "https://majapahit.dpro.events";
const desc = "Trail run di kaki Gunung Penanggungan, Minggu 27 Juni 2027 di Aone Trawas, Mojokerto. Pendaftaran, pilihan jersey, kamar, dan merchandise ada dalam satu pesanan.";

const robots = process.env.SITE_NOINDEX === "1" ? { index: false, follow: false } : undefined;

const majapahit: Metadata = {
  metadataBase: new URL(site),
  title: { default: "Majapahit Trail Run 2027 · Aone Trawas", template: "%s · Majapahit Trail Run 2027" },
  description: desc,
  openGraph: { title: "Majapahit Trail Run 2027", description: desc, images: ["/foto/gapura-pagi-3.webp"], locale: "id_ID", type: "website" },
  robots,
};

// Domain Negoro Aone punya merek sendiri: judul, alamat dasar gambar pratinjau, dan deskripsi tidak boleh
// membawa Majapahit Trail Run. Host lain tetap memakai metadata Majapahit seperti sebelumnya.
const descNegoro = "NEGoro A-ONE, perayaan Tahun Baru di A-One Trawas, Mojokerto. 30 Desember 2026 sampai 1 Januari 2027. Dolan, Mangan, Nginep, Seneng Bareng.";
const negoro = (): Metadata => ({
  metadataBase: new URL(siteBase("negoro")),
  title: { default: "Dolan ing NEGoro A-ONE · A-One Trawas", template: "%s · NEGoro A-ONE" },
  description: descNegoro,
  openGraph: { title: "Dolan ing NEGoro A-ONE", description: descNegoro, images: ["/negoro/img/judul.png"], locale: "id_ID", type: "website", siteName: "NEGoro A-ONE" },
  robots,
});

export async function generateMetadata(): Promise<Metadata> {
  return situsDariHost((await headers()).get("host")) === "negoro" ? negoro() : majapahit;
}

export const viewport: Viewport = { themeColor: "#F2EAE3", width: "device-width", initialScale: 1 };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // Nonce dari src/proxy.ts; membaca headers() juga membuat halaman dirender per permintaan, syarat CSP nonce.
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  return (
    <html lang="id" suppressHydrationWarning className={`${head.variable} ${body.variable} ${mono.variable} ${serif.variable} ${onest.variable}`}>
      <head>
        <script nonce={nonce} dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('js')" }} />
      </head>
      <body>
        {children}
        <Reveal />
      </body>
    </html>
  );
}
