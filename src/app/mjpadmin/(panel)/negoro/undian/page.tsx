import type { Prisma } from "@prisma/client";
import UndiClient from "@/components/negoro/UndiClient";
import { FINANCE, requireAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/db";
import { wib } from "@/lib/format";
import { getSettings } from "@/lib/settings";

export const metadata = { title: "Undian lucky draw" };

export default async function Undian({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  await requireAdmin(FINANCE);
  const q = ((await searchParams).q ?? "").trim().slice(0, 80);
  const where: Prisma.LuckyEntryWhereInput = q ? { OR: [{ wristband: { qr: { contains: q.toUpperCase() } } }, { wristband: { participant: { name: { contains: q, mode: "insensitive" } } } }, { wristband: { participant: { ticketCode: { contains: q.toUpperCase() } } } }] } : {};
  const [s, siap, total, menang, list, histori] = await Promise.all([
    getSettings(),
    prisma.luckyEntry.count({ where: { status: "REGISTERED", draw: null, wristband: { status: "ASSIGNED" } } }),
    prisma.luckyEntry.count(),
    prisma.luckyEntry.count({ where: { status: "WINNER" } }),
    prisma.luckyEntry.findMany({ where, include: { wristband: { include: { participant: { select: { name: true, ticketCode: true, categoryName: true } } } } }, orderBy: { createdAt: "desc" }, take: 200 }),
    prisma.luckyDraw.findMany({ include: { entry: { include: { wristband: { include: { participant: { select: { name: true, ticketCode: true } } } } } } }, orderBy: { createdAt: "desc" } }),
  ]);
  const nama = (id: string) => s.zonaNegoro.find((z) => z.id === id)?.nama ?? id;
  return (
    <>
      <p className="eb">Negoro Aone</p><h1 style={{ marginTop: 10 }}>Undian <span className="it">lucky draw.</span></h1>
      <div className="kpi">
        <div><span>Peserta terdaftar</span><b>{total}</b></div>
        <div><span>Siap diundi</span><b>{siap}</b></div>
        <div><span>Pemenang</span><b>{menang}</b></div>
        <div><span>Undian dilakukan</span><b>{histori.length}</b></div>
      </div>
      <div style={{ marginTop: 20 }}><UndiClient siap={siap} /></div>
      <div className="card" style={{ marginTop: 20 }}>
        <h3 style={{ fontSize: 22 }}>Histori undian</h3>
        <div className="tablewrap"><table style={{ marginTop: 12 }}>
          <thead><tr><th>Waktu</th><th>Pemenang</th><th>QR gelang</th><th>Hadiah</th><th>Admin</th></tr></thead>
          <tbody>{histori.map((d) => <tr key={d.id}><td className="small">{wib(d.createdAt)}</td><td><b>{d.entry.wristband.participant?.name ?? "-"}</b><br /><span className="mono tiny">{d.entry.wristband.participant?.ticketCode}</span></td><td className="mono small">{d.entry.wristband.qr}</td><td>{d.prize ?? "-"}</td><td className="small">{d.operator}</td></tr>)}</tbody>
        </table></div>
        {histori.length === 0 && <p className="muted small" style={{ marginTop: 10 }}>Belum ada undian.</p>}
      </div>
      <div className="card" style={{ marginTop: 20 }}>
        <div className="between" style={{ alignItems: "center" }}>
          <h3 style={{ fontSize: 22 }}>Peserta</h3>
          <form className="row" style={{ gap: 8, flexWrap: "nowrap", flex: "0 1 440px", minWidth: 0 }}><input name="q" defaultValue={q} className="input" placeholder="Nama, kode tiket, atau QR gelang" style={{ flex: 1, minWidth: 0 }} /><button className="btn w">Cari</button></form>
        </div>
        <div className="tablewrap"><table style={{ marginTop: 12 }}>
          <thead><tr><th>Nama</th><th>QR gelang</th><th>Zona</th><th>Daftar</th><th>Status</th></tr></thead>
          <tbody>{list.map((e) => (
            <tr key={e.id}><td><b>{e.wristband.participant?.name ?? "-"}</b><br /><span className="mono tiny">{e.wristband.participant?.ticketCode}</span></td><td className="mono small">{e.wristband.qr}</td>
              <td className="small">{e.stickerCount}: {e.zones.map(nama).join(", ")}</td><td className="small">{wib(e.createdAt)} · {e.operator}</td>
              <td><span className={`pill ${e.status === "WINNER" ? "ok" : e.wristband.status === "VOID" ? "r" : "warn"}`}>{e.wristband.status === "VOID" ? "GELANG VOID" : e.status}</span></td></tr>
          ))}</tbody>
        </table></div>
        {list.length === 0 && <p className="muted small" style={{ marginTop: 10 }}>{q ? "Tidak ada yang cocok." : "Belum ada peserta."}</p>}
      </div>
    </>
  );
}
