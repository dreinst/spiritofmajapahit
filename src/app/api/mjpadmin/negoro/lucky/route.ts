import { NextResponse } from "next/server";
import { daftarLucky, infoLucky } from "@/lib/negoro";
import { bodyJson, petugas, teks } from "@/lib/negoro-api";

// Lucky Draw Counter. GET ?qr= menampilkan identitas dan status; POST { qr, zones } mendaftarkan.
export async function GET(req: Request) {
  const g = await petugas();
  if ("gagal" in g) return g.gagal;
  return NextResponse.json(await infoLucky(new URL(req.url).searchParams.get("qr") ?? "", g.a.username));
}

export async function POST(req: Request) {
  const g = await petugas();
  if ("gagal" in g) return g.gagal;
  const b = await bodyJson(req);
  const qr = teks(b.qr, 60);
  const zones = Array.isArray(b.zones) ? b.zones.slice(0, 10).map((z) => teks(z, 40)) : [];
  if (!qr) return NextResponse.json({ error: "Scan QR gelang dulu" }, { status: 400 });
  const r = await daftarLucky(qr, zones, g.a.username);
  return NextResponse.json(r, { status: r.ok ? 200 : 409 });
}
