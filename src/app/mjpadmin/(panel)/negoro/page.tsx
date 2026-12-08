import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { FINANCE, requireAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/db";
import { rupiah, wib } from "@/lib/format";
import { AKTIVITAS, BAYAR, EVENT_NEGORO, MIN_ZONA } from "@/lib/negoro";
import { getSettings } from "@/lib/settings";

export const metadata = { title: "Negoro Aone" };
const tonBayar = (s: string) => (s === "PAID" ? "ok" : s === "PENDING" || s === "VERIFY" ? "warn" : "r");

function Bars({ rows, max }: { rows: [string, number][]; max: number }) {
  return <>{rows.map(([l, n]) => <div key={l} className="barrow"><span className="lb">{l}</span><span className="tr"><i style={{ width: `${max ? Math.min(100, (n / max) * 100) : 0}%` }} /></span><span className="n">{n}</span></div>)}</>;
}

// Dashboard Negoro Aone: angka utama, rekap stiker per zona, dan daftar pengunjung dengan riwayat aktivitas.
export default async function DashboardNegoro({ searchParams }: { searchParams: Promise<{ q?: string; p?: string }> }) {
  await requireAdmin(FINANCE);
  const sp = await searchParams;
  const q = (sp.q ?? "").trim().slice(0, 80);
  const reg = { event: EVENT_NEGORO };
  const cari: Prisma.ParticipantWhereInput = q ? { OR: [
    { name: { contains: q, mode: "insensitive" } }, { phone: { contains: q.replace(/\D/g, "") || q } }, { ticketCode: { contains: q.toUpperCase() } },
    { registration: { code: { contains: q.toUpperCase() } } }, { registration: { buyerPhone: { contains: q.replace(/\D/g, "") || q } } }, { wristband: { qr: { contains: q.toUpperCase() } } },
  ] } : {};
  const [s, regs, tiket, tiketLunas, gelang, ditukar, checkin, lucky, menang, entri, list, total] = await Promise.all([
    getSettings(),
    prisma.registration.findMany({ where: reg, select: { status: true, total: true } }),
    prisma.participant.count({ where: { registration: reg } }),
    prisma.participant.count({ where: { registration: { ...reg, status: "PAID" } } }),
    prisma.wristband.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.wristband.count({ where: { participantId: { not: null } } }),
    prisma.checkin.count(),
    prisma.luckyEntry.count(),
    prisma.luckyEntry.count({ where: { status: "WINNER" } }),
    prisma.luckyEntry.findMany({ select: { zones: true, stickerCount: true } }),
    prisma.participant.findMany({ where: { registration: reg, ...cari }, include: { registration: { select: { code: true, status: true, buyerName: true } }, wristband: { include: { checkin: true, lucky: true } } }, orderBy: { createdAt: "desc" }, take: 60 }),
    prisma.participant.count({ where: { registration: reg, ...cari } }),
  ]);
  const lunas = regs.filter((r) => r.status === "PAID");
  const g = (st: string) => gelang.find((x) => x.status === st)?._count._all ?? 0;
  const perZona: [string, number][] = s.zonaNegoro.map((z) => [z.nama, entri.filter((e) => e.zones.includes(z.id)).length]);
  const perJumlah: [string, number][] = [3, 4, 5].map((n) => [`${n} zona`, entri.filter((e) => e.stickerCount === n).length]);
  const detail = sp.p ? await prisma.participant.findFirst({ where: { id: sp.p.slice(0, 40), registration: reg }, include: { registration: true, wristband: { include: { checkin: true, lucky: { include: { draw: true } } } } } }) : null;
  const logs = detail ? await prisma.activityLog.findMany({ where: { OR: [{ participantId: detail.id }, ...(detail.wristband ? [{ wristbandId: detail.wristband.id }] : [])] }, orderBy: { createdAt: "asc" }, take: 200 }) : [];
  const href = (p?: string) => `?${new URLSearchParams({ ...(q ? { q } : {}), ...(p ? { p } : {}) })}`;
  return (
    <>
      <div className="between">
        <div><p className="eb">{s.tanggalNegoro} · A-One Trawas</p><h1 style={{ marginTop: 10 }}>Negoro <span className="it">Aone.</span></h1></div>
        <div className="row"><Link href="/mjpadmin/negoro/gelang" className="btn w sm">Stok gelang</Link><Link href="/mjpadmin/negoro/undian" className="btn w sm">Undian</Link><Link href="/mjpadmin/stasiun" className="btn k sm">Stasiun</Link></div>
      </div>
      <div className="kpi">
        <div><span>Total registrasi</span><b>{regs.length}</b><small>{lunas.length} pesanan lunas</small></div>
        <div><span>Pembayaran lunas</span><b style={{ fontSize: "clamp(22px,2.2vw,40px)", paddingTop: 10, whiteSpace: "nowrap" }}>{rupiah(lunas.reduce((a, r) => a + r.total, 0))}</b><small>{regs.filter((r) => ["PENDING", "VERIFY"].includes(r.status)).length} pesanan menunggu</small></div>
        <div><span>Total tiket</span><b>{tiket}</b><small>{tiketLunas} lunas · {ditukar} sudah ditukar</small></div>
        <div><span>Check-in</span><b>{checkin}</b><small>dari {ditukar} gelang ditukar</small></div>
      </div>
      <div className="kpi" style={{ marginTop: 12 }}>
        <div><span>Gelang tersedia</span><b>{g("AVAILABLE")}</b><small>stok belum dipakai</small></div>
        <div><span>Gelang assigned</span><b>{g("ASSIGNED")}</b><small>{g("VOID")} VOID</small></div>
        <div><span>Lucky draw</span><b>{lucky}</b><small>peserta terdaftar</small></div>
        <div><span>Pemenang</span><b>{menang}</b><small>{lucky - menang} belum menang</small></div>
      </div>
      <div className="grid2" style={{ marginTop: 20 }}>
        <div className="card"><p className="eb">Rekap stiker per zona (peserta lucky draw)</p><div style={{ marginTop: 10 }}><Bars rows={perZona} max={Math.max(1, lucky)} /></div></div>
        <div className="card"><p className="eb">Jumlah zona per peserta (minimal {MIN_ZONA})</p><div style={{ marginTop: 10 }}><Bars rows={perJumlah} max={Math.max(1, lucky)} /></div></div>
      </div>

      {detail && (
        <div className="card" style={{ marginTop: 20 }} id="detail">
          <div className="between" style={{ alignItems: "center" }}><h3 style={{ fontSize: 22 }}>{detail.name}</h3><Link href={href()} className="btn w sm">Tutup</Link></div>
          <p className="muted small" style={{ marginTop: 4 }}>{detail.categoryName} · <span className="mono">{detail.ticketCode}</span> · pesanan <span className="mono">{detail.registration.code}</span> ({BAYAR[detail.registration.status] ?? detail.registration.status}) · {detail.phone} · {detail.email}</p>
          <p className="small" style={{ marginTop: 6 }}>Gelang: {detail.wristband ? <><b className="mono">{detail.wristband.qr}</b> ({detail.wristband.status})</> : "belum ditukar"}{detail.wristband?.checkin && <> · masuk {wib(detail.wristband.checkin.createdAt)} di {detail.wristband.checkin.gate}</>}{detail.wristband?.lucky && <> · lucky draw {detail.wristband.lucky.status}, zona {detail.wristband.lucky.zones.map((id) => s.zonaNegoro.find((z) => z.id === id)?.nama ?? id).join(", ")}</>}</p>
          <div className="tablewrap"><table style={{ marginTop: 12 }}>
            <thead><tr><th>Waktu</th><th>Aktivitas</th><th>Operator</th><th>Stasiun</th><th>Catatan</th></tr></thead>
            <tbody>{logs.map((l) => <tr key={l.id}><td className="small">{wib(l.createdAt)}</td><td><b>{AKTIVITAS[l.type] ?? l.type}</b></td><td className="small">{l.operator}</td><td className="small">{l.station ?? "-"}</td><td className="small">{l.notes ?? ""}</td></tr>)}</tbody>
          </table></div>
          {logs.length === 0 && <p className="muted small" style={{ marginTop: 10 }}>Belum ada aktivitas.</p>}
        </div>
      )}

      <div className="card" style={{ marginTop: 20 }}>
        <div className="between" style={{ alignItems: "center" }}>
          <h3 style={{ fontSize: 22 }}>Pengunjung</h3>
          <form className="row" style={{ gap: 8, flexWrap: "nowrap", flex: "0 1 520px", minWidth: 0 }}><input name="q" defaultValue={q} className="input" placeholder="Nama, WhatsApp, kode registrasi, kode tiket, QR gelang" style={{ flex: 1, minWidth: 0 }} /><button className="btn w">Cari</button></form>
        </div>
        <div className="tablewrap"><table style={{ marginTop: 12 }}>
          <thead><tr><th>Tiket</th><th>Nama</th><th>Pesanan</th><th>Bayar</th><th>Gelang</th><th>Check-in</th><th>Lucky draw</th><th></th></tr></thead>
          <tbody>{list.map((p) => (
            <tr key={p.id}>
              <td className="mono small">{p.ticketCode}<br /><span className="muted tiny">{p.categoryName}</span></td>
              <td><b>{p.name}</b><br /><span className="muted tiny">{p.phone}</span></td>
              <td className="mono small">{p.registration.code}</td>
              <td><span className={`pill ${tonBayar(p.registration.status)}`}>{BAYAR[p.registration.status] ?? p.registration.status}</span></td>
              <td>{p.wristband ? <><span className={`pill ${p.wristband.status === "VOID" ? "r" : "ok"}`}>REDEEMED{p.wristband.status === "VOID" ? " · VOID" : ""}</span><br /><span className="mono tiny">{p.wristband.qr}</span></> : <span className="pill g">Belum</span>}</td>
              <td className="small">{p.wristband?.checkin ? <>{wib(p.wristband.checkin.createdAt)}<br /><span className="muted tiny">{p.wristband.checkin.gate}</span></> : "-"}</td>
              <td>{p.wristband?.lucky ? <span className={`pill ${p.wristband.lucky.status === "WINNER" ? "ok" : "warn"}`}>{p.wristband.lucky.status}</span> : "-"}</td>
              <td><Link href={`${href(p.id)}#detail`} className="btn w sm">Riwayat</Link></td>
            </tr>
          ))}</tbody>
        </table></div>
        <p className="muted small" style={{ marginTop: 10 }}>{total > list.length ? `Menampilkan ${list.length} dari ${total} tiket. Persempit dengan pencarian.` : `${total} tiket.`}</p>
      </div>
    </>
  );
}
