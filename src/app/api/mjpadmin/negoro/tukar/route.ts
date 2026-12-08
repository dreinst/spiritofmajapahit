import { NextResponse } from "next/server";
import { cariPesanan, serahAddon, tukar } from "@/lib/negoro";
import { bodyJson, petugas, teks } from "@/lib/negoro-api";

// Redemption Counter. GET ?q= kode pesanan atau kode tiket; POST { ticket, qr } menukar; POST { addon } menyerahkan add on.
export async function GET(req: Request) {
  const g = await petugas();
  if ("gagal" in g) return g.gagal;
  const pesanan = await cariPesanan(new URL(req.url).searchParams.get("q") ?? "");
  if (!pesanan) return NextResponse.json({ error: "Pesanan atau tiket tidak ditemukan. Cek kode registrasi (MJP-2027-XXXXX) atau kode tiket (MJP-XXXXX)." }, { status: 404 });
  return NextResponse.json(pesanan);
}

export async function POST(req: Request) {
  const g = await petugas();
  if ("gagal" in g) return g.gagal;
  const b = await bodyJson(req);
  if (b.addon) {
    const ok = await serahAddon(teks(b.addon, 40), g.a.username);
    return ok ? NextResponse.json({ ok }) : NextResponse.json({ error: "Add on tidak ditemukan atau pesanan belum lunas" }, { status: 400 });
  }
  const ticket = teks(b.ticket, 20), qr = teks(b.qr, 60);
  if (!ticket || !qr) return NextResponse.json({ error: "Pilih tiket dan scan QR gelang dulu" }, { status: 400 });
  const r = await tukar(ticket, qr, g.a.username);
  return NextResponse.json(r, { status: r.ok ? 200 : 409 });
}
