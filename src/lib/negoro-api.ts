import { NextResponse } from "next/server";
import { getAdmin, SCAN, type AdminRole } from "@/lib/admin-auth";
import { limited } from "@/lib/rate-limit";

// Penjaga route API stasiun Negoro Aone: sesi panitia sah, peran berhak, dan batas laju per akun.
export async function petugas(roles: AdminRole[] = SCAN) {
  const a = await getAdmin();
  if (!a || !roles.includes(a.role)) return { gagal: NextResponse.json({ error: "Tidak diizinkan" }, { status: 403 }) } as const;
  if (limited(`negoro:${a.id}`, 300, 60_000)) return { gagal: NextResponse.json({ error: "Terlalu cepat, tunggu sebentar" }, { status: 429 }) } as const;
  return { a } as const;
}

export const bodyJson = async (req: Request) => ((await req.json().catch(() => ({}))) ?? {}) as Record<string, unknown>;
export const teks = (v: unknown, max = 80) => (typeof v === "string" ? v.trim().slice(0, max) : "");
