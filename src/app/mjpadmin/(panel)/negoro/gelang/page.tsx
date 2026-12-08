import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { FINANCE, requireAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/db";
import { wib } from "@/lib/format";
import { imporGelangAction, voidGelangAction } from "../../../negoro-actions";

export const metadata = { title: "Stok gelang" };
const STATUS = ["AVAILABLE", "ASSIGNED", "VOID"] as const;
const tone: Record<string, string> = { AVAILABLE: "g", ASSIGNED: "ok", VOID: "r" };
const GAGAL: Record<string, string> = { kosong: "Isi daftar QR atau pilih berkas CSV dulu.", alasan: "Isi alasan VOID dulu.", void: "Gelang tidak ditemukan atau sudah VOID." };

export default async function Gelang({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireAdmin(FINANCE);
  const sp = await searchParams;
  const st = STATUS.includes(sp.s as never) ? sp.s : "";
  const q = (sp.q ?? "").trim().toUpperCase().slice(0, 60);
  const where: Prisma.WristbandWhereInput = { ...(st ? { status: st } : {}), ...(q ? { OR: [{ qr: { contains: q } }, { participant: { ticketCode: { contains: q } } }, { participant: { name: { contains: q, mode: "insensitive" } } }] } : {}) };
  const [hitung, list, total] = await Promise.all([
    prisma.wristband.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.wristband.findMany({ where, include: { participant: { select: { name: true, ticketCode: true } }, checkin: true }, orderBy: [{ assignedAt: { sort: "desc", nulls: "last" } }, { qr: "asc" }], take: 200 }),
    prisma.wristband.count({ where }),
  ]);
  const n = (s: string) => hitung.find((h) => h.status === s)?._count._all ?? 0;
  const chip = (v: string, l: string) => <Link href={`?s=${v}${q ? `&q=${encodeURIComponent(q)}` : ""}`} className={`btn sm ${st === v ? "k" : "w"}`}>{l}</Link>;
  return (
    <>
      <p className="eb">Negoro Aone</p><h1 style={{ marginTop: 10 }}>Stok <span className="it">gelang.</span></h1>
      <div className="kpi">
        <div><span>Total stok</span><b>{n("AVAILABLE") + n("ASSIGNED") + n("VOID")}</b></div>
        <div><span>Tersedia</span><b>{n("AVAILABLE")}</b></div>
        <div><span>Assigned</span><b>{n("ASSIGNED")}</b></div>
        <div><span>VOID</span><b>{n("VOID")}</b></div>
      </div>
      {sp.baru !== undefined && <p className="note" style={{ marginTop: 16 }}>Impor selesai: {sp.baru} gelang baru, {sp.dup} duplikat dilewati, {sp.salah} baris tidak valid.</p>}
      {sp.void && <p className="note" style={{ marginTop: 16 }}>Gelang {sp.void} sudah ditandai VOID dan tidak lolos gate lagi.</p>}
      {sp.gagal && <p className="err" style={{ marginTop: 16 }}>{GAGAL[sp.gagal] ?? "Gagal."}</p>}
      <div className="grid2" style={{ marginTop: 20, alignItems: "start" }}>
        <form action={imporGelangAction} className="card">
          <h3 style={{ fontSize: 22 }}>Impor QR pra-cetak</h3>
          <p className="muted small" style={{ marginTop: 4 }}>Tempel satu QR per baris, atau unggah CSV (kolom berjudul &quot;qr&quot;, atau kolom pertama). Duplikat dilewati dan dilaporkan jumlahnya.</p>
          <label className="field" style={{ marginTop: 12 }}><span className="lbl">Daftar QR</span><textarea name="daftar" className="input" rows={6} style={{ height: "auto", paddingTop: 12, fontFamily: "var(--f-mono)" }} placeholder={"WB-8F92KX71\nWB-3HQ7MZ2P"} /></label>
          <label className="field" style={{ marginTop: 12 }}><span className="lbl">Atau berkas CSV</span><input type="file" name="berkas" accept=".csv,.txt,text/csv,text/plain" className="input" style={{ paddingTop: 12 }} /></label>
          <button className="btn r" style={{ marginTop: 14 }}>Impor</button>
        </form>
        <form action={voidGelangAction} className="card">
          <h3 style={{ fontSize: 22 }}>Tandai VOID</h3>
          <p className="muted small" style={{ marginTop: 4 }}>Untuk gelang rusak atau hilang. Gelang VOID tidak lolos gate dan tidak ikut undian. Tiket yang sudah memakainya tetap tercatat sudah ditukar dan tidak bisa ditukar lagi.</p>
          <label className="field" style={{ marginTop: 12 }}><span className="lbl">QR gelang</span><input name="qr" className="input mono" required defaultValue={q} maxLength={60} /></label>
          <label className="field" style={{ marginTop: 12 }}><span className="lbl">Alasan</span><input name="alasan" className="input" required maxLength={200} placeholder="Contoh: hilang, dilaporkan pengunjung" /></label>
          <button className="btn k" style={{ marginTop: 14 }}>Tandai VOID</button>
        </form>
      </div>
      <div className="card" style={{ marginTop: 20 }}>
        <form className="row" style={{ gap: 8 }}><input type="hidden" name="s" value={st} /><input name="q" defaultValue={q} className="input" placeholder="Cari QR, kode tiket, atau nama" style={{ maxWidth: 340 }} /><button className="btn w">Cari</button></form>
        <div className="row" style={{ gap: 6, marginTop: 12 }}>{chip("", "Semua")}{chip("AVAILABLE", "Tersedia")}{chip("ASSIGNED", "Assigned")}{chip("VOID", "VOID")}</div>
        <div className="tablewrap"><table style={{ marginTop: 12 }}>
          <thead><tr><th>QR</th><th>Status</th><th>Tiket</th><th>Ditukar</th><th>Check-in</th><th>Catatan</th></tr></thead>
          <tbody>{list.map((w) => (
            <tr key={w.id}><td className="mono small">{w.qr}</td><td><span className={`pill ${tone[w.status]}`}>{w.status}</span></td>
              <td>{w.participant ? <><b>{w.participant.name}</b><br /><span className="mono tiny">{w.participant.ticketCode}</span></> : "-"}</td>
              <td className="small">{w.assignedAt ? `${wib(w.assignedAt)} · ${w.assignedBy}` : "-"}</td>
              <td className="small">{w.checkin ? `${wib(w.checkin.createdAt)} · ${w.checkin.gate}` : "-"}</td>
              <td className="small">{w.status === "VOID" ? `${w.voidReason ?? ""}${w.voidedBy ? ` (${w.voidedBy})` : ""}` : ""}</td></tr>
          ))}</tbody>
        </table></div>
        <p className="muted small" style={{ marginTop: 10 }}>{total > list.length ? `Menampilkan ${list.length} dari ${total}. Persempit dengan pencarian.` : `${total} gelang.`}</p>
      </div>
    </>
  );
}
