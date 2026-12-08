import { NextResponse } from "next/server";
import { FINANCE } from "@/lib/admin-auth";
import { undi } from "@/lib/negoro";
import { bodyJson, petugas, teks } from "@/lib/negoro-api";

// Undian lucky draw, hanya superadmin dan admin. POST { prize } memilih satu pemenang di server.
export async function POST(req: Request) {
  const g = await petugas(FINANCE);
  if ("gagal" in g) return g.gagal;
  const b = await bodyJson(req);
  const r = await undi(teks(b.prize, 120), g.a.username);
  return NextResponse.json(r, { status: r.ok ? 200 : 409 });
}
