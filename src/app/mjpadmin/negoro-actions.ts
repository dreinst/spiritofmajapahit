"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { FINANCE, requireAdmin } from "@/lib/admin-auth";
import { imporGelang, voidGelang } from "@/lib/negoro";

// Impor QR gelang pra-cetak: tempelan teks dan/atau berkas CSV.
export async function imporGelangAction(form: FormData) {
  const a = await requireAdmin(FINANCE);
  let teks = String(form.get("daftar") ?? "");
  const f = form.get("berkas");
  if (f instanceof File && f.size > 0) teks += "\n" + (await f.text());
  if (!teks.trim()) redirect("/mjpadmin/negoro/gelang?gagal=kosong");
  const r = await imporGelang(teks.slice(0, 900_000), a.username);
  revalidatePath("/mjpadmin", "layout");
  redirect(`/mjpadmin/negoro/gelang?baru=${r.baru}&dup=${r.duplikat}&salah=${r.salah}`);
}

export async function voidGelangAction(form: FormData) {
  const a = await requireAdmin(FINANCE);
  const qr = String(form.get("qr") ?? "").slice(0, 60);
  const alasan = String(form.get("alasan") ?? "").trim().slice(0, 200);
  if (!alasan) redirect(`/mjpadmin/negoro/gelang?gagal=alasan&q=${encodeURIComponent(qr)}`);
  const ok = await voidGelang(qr, alasan, a.username);
  revalidatePath("/mjpadmin", "layout");
  redirect(`/mjpadmin/negoro/gelang?${ok ? "void" : "gagal"}=${encodeURIComponent(ok ? qr : "void")}&q=${encodeURIComponent(qr)}`);
}
