import { NextResponse } from "next/server";
import { masuk } from "@/lib/negoro";
import { bodyJson, petugas, teks } from "@/lib/negoro-api";
import { getSettings } from "@/lib/settings";

// Main Entrance Gate. POST { qr, gate } menghasilkan VALID / ALREADY / INVALID.
export async function POST(req: Request) {
  const g = await petugas();
  if ("gagal" in g) return g.gagal;
  const b = await bodyJson(req);
  const gate = teks(b.gate, 60), qr = teks(b.qr, 60);
  const s = await getSettings();
  if (!s.gateNegoro.includes(gate)) return NextResponse.json({ error: "Gate tidak dikenal, pilih gate lagi", gates: s.gateNegoro }, { status: 400 });
  if (!qr) return NextResponse.json({ error: "Scan QR gelang dulu" }, { status: 400 });
  return NextResponse.json(await masuk(qr, gate, g.a.username));
}
