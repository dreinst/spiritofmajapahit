import { randomInt } from "node:crypto";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { ORDER_RE, TICKET_RE } from "@/lib/codes";
import { itemLabel } from "@/lib/regs";
import { getSettings } from "@/lib/settings";

// Sistem gelang Negoro Aone: penukaran e-ticket ke gelang ber-QR pra-cetak, gate, registrasi lucky draw, undian.
// Semua aturan dijaga di server dan di database (constraint unik + update bersyarat), jadi aman dipakai dari
// banyak perangkat sekaligus. Setiap aksi dan penolakan dicatat di ActivityLog beserta operator dan waktunya.

export const EVENT_NEGORO = "negoro";
export const MIN_ZONA = 3;
// QR gelang: huruf besar, angka, dan tanda hubung (contoh WB-8F92KX71).
export const QR_RE = /^[A-Z0-9][A-Z0-9-]{2,39}$/;
export const bersihQr = (v: string) => String(v ?? "").trim().toUpperCase().replace(/\s+/g, "").slice(0, 60);

class Tolak extends Error {}
const unikBentrok = (e: unknown) => e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002";

type Log = { type: string; operator: string; wristbandId?: string | null; participantId?: string | null; qr?: string | null; station?: string | null; notes?: string | null };
const data = (l: Log) => ({ type: l.type, operator: l.operator, wristbandId: l.wristbandId ?? null, participantId: l.participantId ?? null, qr: l.qr ? l.qr.slice(0, 60) : null, station: l.station ?? null, notes: l.notes ?? null });
export const catat = (l: Log) => prisma.activityLog.create({ data: data(l) });

// ===== Penukaran =====

// Cari pesanan lewat kode pesanan (MJP-2027-XXXXX) atau kode tiket dari QR e-ticket (MJP-XXXXX).
export async function cariPesanan(q: string) {
  const up = q.trim().toUpperCase().slice(0, 30);
  const where = ORDER_RE.test(up) ? { code: up } : TICKET_RE.test(up) ? { participants: { some: { ticketCode: up } } } : null;
  if (!where) return null;
  const reg = await prisma.registration.findFirst({
    where,
    include: { participants: { orderBy: { createdAt: "asc" }, include: { wristband: true } }, items: true },
  });
  if (!reg) return null;
  return {
    code: reg.code, event: reg.event, negoro: reg.event === EVENT_NEGORO, status: reg.status,
    buyerName: reg.buyerName, buyerPhone: reg.buyerPhone, buyerEmail: reg.buyerEmail,
    fokus: TICKET_RE.test(up) ? up : null,
    tickets: reg.participants.map((p) => ({
      code: p.ticketCode, name: p.name, category: p.categoryName,
      wristband: p.wristband ? { qr: p.wristband.qr, status: p.wristband.status, at: p.wristband.assignedAt, by: p.wristband.assignedBy } : null,
    })),
    items: reg.items.map((i) => ({ id: i.id, label: itemLabel(i), picked: !!i.pickedAt })),
  };
}

export type HasilTukar = { ok: true; qr: string; ticket: string; name: string } | { ok: false; alasan: string };

export async function tukar(ticketCode: string, qrMentah: string, operator: string, station = "Redemption Counter"): Promise<HasilTukar> {
  const qr = bersihQr(qrMentah);
  const code = ticketCode.trim().toUpperCase().slice(0, 20);
  const p = await prisma.participant.findUnique({ where: { ticketCode: code }, include: { registration: { select: { status: true, event: true } }, wristband: true } });
  const tolak = async (alasan: string, wristbandId?: string) => {
    await catat({ type: "REDEEM_REJECT", operator, participantId: p?.id, wristbandId, qr, station, notes: `${code}: ${alasan}` });
    return { ok: false as const, alasan };
  };
  if (!p) return tolak("Tiket tidak ditemukan");
  if (p.registration.event !== EVENT_NEGORO) return tolak("Bukan tiket Negoro Aone, tidak bisa ditukar dengan gelang");
  if (p.registration.status !== "PAID") return tolak("Pembayaran tiket belum lunas");
  if (p.wristband) return tolak(`Tiket sudah ditukar dengan gelang ${p.wristband.qr}`);
  if (!QR_RE.test(qr)) return tolak("Format QR gelang tidak dikenal");
  const wb = await prisma.wristband.findUnique({ where: { qr } });
  if (!wb) return tolak("QR gelang tidak terdaftar di stok");
  if (wb.status === "VOID") return tolak("Gelang ini berstatus VOID, pakai gelang lain", wb.id);
  if (wb.status !== "AVAILABLE") return tolak("Gelang sudah dipakai tiket lain", wb.id);
  try {
    await prisma.$transaction(async (tx) => {
      // Update bersyarat: kalau petugas lain baru saja memakai gelang ini, count = 0 dan penukaran dibatalkan.
      const r = await tx.wristband.updateMany({
        where: { id: wb.id, status: "AVAILABLE", participantId: null },
        data: { status: "ASSIGNED", participantId: p.id, assignedAt: new Date(), assignedBy: operator },
      });
      if (r.count !== 1) throw new Tolak("Gelang baru saja dipakai tiket lain");
      await tx.activityLog.create({ data: data({ type: "REDEEM", operator, participantId: p.id, wristbandId: wb.id, qr, station, notes: code }) });
    });
  } catch (e) {
    if (e instanceof Tolak) return tolak(e.message, wb.id);
    // participantId unik: tiket yang sama baru saja ditukar di meja lain.
    if (unikBentrok(e)) return tolak("Tiket baru saja ditukar dengan gelang lain", wb.id);
    throw e;
  }
  return { ok: true, qr, ticket: code, name: p.name };
}

// Add on (kamar, merchandise) diserahkan di Redemption Counter.
export async function serahAddon(itemId: string, operator: string) {
  const it = await prisma.orderItem.findUnique({ where: { id: itemId.slice(0, 40) }, include: { registration: { select: { event: true, status: true } } } });
  if (!it || it.registration.event !== EVENT_NEGORO || it.registration.status !== "PAID") return false;
  const r = await prisma.orderItem.updateMany({ where: { id: it.id, pickedAt: null }, data: { pickedAt: new Date() } });
  if (r.count) await catat({ type: "ADDON_PICKUP", operator, station: "Redemption Counter", notes: itemLabel(it) });
  return true;
}

// ===== Gate =====

export type HasilGate = {
  hasil: "VALID" | "ALREADY" | "INVALID"; alasan?: string; qr: string;
  name?: string; ticket?: string; category?: string; at?: Date; gate?: string;
};

export async function masuk(qrMentah: string, gate: string, operator: string): Promise<HasilGate> {
  const qr = bersihQr(qrMentah);
  const wb = QR_RE.test(qr) ? await prisma.wristband.findUnique({ where: { qr }, include: { participant: { include: { registration: { select: { status: true } } } }, checkin: true } }) : null;
  const orang = wb?.participant ? { name: wb.participant.name, ticket: wb.participant.ticketCode, category: wb.participant.categoryName } : {};
  const invalid = async (alasan: string): Promise<HasilGate> => {
    await catat({ type: "CHECKIN_INVALID", operator, wristbandId: wb?.id, participantId: wb?.participantId, qr, station: gate, notes: alasan });
    return { hasil: "INVALID", alasan, qr, ...orang };
  };
  const sudah = async (c: { createdAt: Date; gate: string }): Promise<HasilGate> => {
    await catat({ type: "CHECKIN_DUPLICATE", operator, wristbandId: wb!.id, participantId: wb!.participantId, qr, station: gate, notes: `Masuk pertama ${c.gate}` });
    return { hasil: "ALREADY", qr, ...orang, at: c.createdAt, gate: c.gate };
  };
  if (!wb) return invalid("QR tidak terdaftar");
  if (wb.status === "VOID") return invalid(`Gelang VOID${wb.voidReason ? ` (${wb.voidReason})` : ""}`);
  if (wb.status !== "ASSIGNED" || !wb.participant) return invalid("Gelang belum ditukar dengan tiket");
  if (wb.participant.registration.status !== "PAID") return invalid("Tiket pada gelang ini tidak lunas");
  if (wb.checkin) return sudah(wb.checkin);
  try {
    const c = await prisma.$transaction(async (tx) => {
      const c = await tx.checkin.create({ data: { wristbandId: wb.id, gate, operator } });
      await tx.activityLog.create({ data: data({ type: "CHECKIN", operator, wristbandId: wb.id, participantId: wb.participantId, qr, station: gate }) });
      return c;
    });
    return { hasil: "VALID", qr, ...orang, at: c.createdAt, gate: c.gate };
  } catch (e) {
    // wristbandId unik: gelang yang sama baru saja di-scan di gate lain.
    if (!unikBentrok(e)) throw e;
    const c = await prisma.checkin.findUnique({ where: { wristbandId: wb.id } });
    return sudah(c!);
  }
}

// ===== Lucky draw =====

async function gelangLucky(qr: string) {
  if (!QR_RE.test(qr)) return null;
  return prisma.wristband.findUnique({ where: { qr }, include: { participant: true, checkin: true, lucky: true } });
}
type GelangLucky = NonNullable<Awaited<ReturnType<typeof gelangLucky>>>;

// Cek 1 sampai 4 dari brief klien, berurutan. Cek 5 (jumlah zona) baru saat mendaftar.
function alasanLucky(wb: GelangLucky | null) {
  if (!wb) return "QR tidak terdaftar di database";
  if (wb.status === "VOID") return "Gelang berstatus VOID";
  if (wb.status !== "ASSIGNED" || !wb.participant) return "Gelang belum ditukar dengan tiket (belum ASSIGNED)";
  if (!wb.checkin) return "Pengunjung belum check-in di gate";
  if (wb.lucky) return `Gelang ini sudah terdaftar lucky draw pada ${jamWib(wb.lucky.createdAt)}`;
  return null;
}
export const jamWib = (d: Date) => new Intl.DateTimeFormat("id-ID", { timeZone: "Asia/Jakarta", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(d);

const viewLucky = (qr: string, wb: GelangLucky | null) => ({
  qr, name: wb?.participant?.name ?? null, ticket: wb?.participant?.ticketCode ?? null, category: wb?.participant?.categoryName ?? null,
  status: wb?.status ?? null, checkinAt: wb?.checkin?.createdAt ?? null, checkinGate: wb?.checkin?.gate ?? null,
  lucky: wb?.lucky ? { at: wb.lucky.createdAt, zones: wb.lucky.zones, status: wb.lucky.status } : null,
});

// Scan di Lucky Draw Counter. Kalau langsung gagal cek 1 sampai 4, penolakannya ikut dicatat di log.
export async function infoLucky(qrMentah: string, operator: string, station = "Lucky Draw Counter") {
  const qr = bersihQr(qrMentah);
  const wb = await gelangLucky(qr);
  const alasan = alasanLucky(wb);
  if (alasan) await catat({ type: "LUCKY_REJECT", operator, wristbandId: wb?.id, participantId: wb?.participantId, qr, station, notes: alasan });
  return { ...viewLucky(qr, wb), alasan };
}

export async function daftarLucky(qrMentah: string, zonaDipilih: string[], operator: string, station = "Lucky Draw Counter") {
  const qr = bersihQr(qrMentah);
  const [wb, s] = await Promise.all([gelangLucky(qr), getSettings()]);
  const tolak = async (alasan: string) => {
    await catat({ type: "LUCKY_REJECT", operator, wristbandId: wb?.id, participantId: wb?.participantId, qr, station, notes: alasan });
    return { ok: false as const, alasan, ...viewLucky(qr, wb) };
  };
  const a = alasanLucky(wb);
  if (a) return tolak(a);
  const kenal = new Set(s.zonaNegoro.map((z) => z.id));
  const zones = [...new Set(zonaDipilih.map(String))].filter((z) => kenal.has(z));
  if (zones.length < MIN_ZONA) return tolak(`Stiker baru dari ${zones.length} zona berbeda, minimal ${MIN_ZONA} zona`);
  try {
    await prisma.$transaction(async (tx) => {
      await tx.luckyEntry.create({ data: { wristbandId: wb!.id, zones, stickerCount: zones.length, operator } });
      await tx.activityLog.create({ data: data({ type: "LUCKY_REGISTER", operator, wristbandId: wb!.id, participantId: wb!.participantId, qr, station, notes: `${zones.length} zona: ${zones.join(", ")}` }) });
    });
  } catch (e) {
    // wristbandId unik: petugas lain baru saja mendaftarkan gelang ini.
    if (unikBentrok(e)) return tolak("Gelang ini baru saja terdaftar lucky draw di meja lain");
    throw e;
  }
  return { ok: true as const, ...viewLucky(qr, await gelangLucky(qr)) };
}

// Undian: kunci advisory membuat undian dari beberapa admin berjalan bergantian, jadi satu peserta tidak bisa
// terpilih dua kali. Peserta dengan gelang yang sudah VOID tidak ikut diundi.
export async function undi(prize: string, operator: string) {
  try {
    return await prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(272031)`;
      const calon = await tx.luckyEntry.findMany({ where: { status: "REGISTERED", draw: null, wristband: { status: "ASSIGNED" } }, select: { id: true }, orderBy: { createdAt: "asc" } });
      if (!calon.length) throw new Tolak("Tidak ada peserta terdaftar yang belum menang");
      const pick = calon[randomInt(calon.length)];
      const r = await tx.luckyEntry.updateMany({ where: { id: pick.id, status: "REGISTERED" }, data: { status: "WINNER" } });
      if (r.count !== 1) throw new Tolak("Undian bentrok, silakan ulangi");
      const d = await tx.luckyDraw.create({ data: { entryId: pick.id, prize: prize || null, operator }, include: { entry: { include: { wristband: { include: { participant: true } } } } } });
      const w = d.entry.wristband;
      await tx.activityLog.create({ data: data({ type: "DRAW_WIN", operator, wristbandId: w.id, participantId: w.participantId, qr: w.qr, station: "Undian", notes: prize || null }) });
      return { ok: true as const, id: d.id, at: d.createdAt, prize: d.prize, qr: w.qr, name: w.participant?.name ?? "-", ticket: w.participant?.ticketCode ?? "-", category: w.participant?.categoryName ?? "-", calon: calon.length };
    }, { timeout: 15_000 });
  } catch (e) {
    if (e instanceof Tolak) return { ok: false as const, alasan: e.message };
    throw e;
  }
}

// ===== Stok gelang =====

// Tempelan teks (satu QR per baris) atau CSV. Untuk CSV berkolom, dipakai kolom berjudul "qr" kalau ada,
// selain itu kolom pertama. Duplikat (di daftar maupun di stok) dilewati dan dilaporkan jumlahnya.
export function bacaDaftarQr(teks: string) {
  const baris = teks.replace(/^﻿/, "").split(/\r?\n/).map((b) => b.trim()).filter(Boolean);
  const pisah = (b: string) => b.split(/[;,\t]/).map((c) => c.trim().replace(/^"|"$/g, ""));
  let kolom = 0, mulai = 0;
  if (baris.length && /[;,\t]/.test(baris[0])) {
    const i = pisah(baris[0]).findIndex((c) => /qr/i.test(c));
    if (i >= 0) { kolom = i; mulai = 1; }
  }
  const nilai = baris.slice(mulai).map((b) => bersihQr(pisah(b)[kolom] ?? "")).filter(Boolean);
  const valid = nilai.filter((v) => QR_RE.test(v));
  return { valid, salah: nilai.length - valid.length };
}

export async function imporGelang(teks: string, operator: string) {
  const { valid, salah } = bacaDaftarQr(teks);
  const unik = [...new Set(valid)];
  let baru = 0;
  for (let i = 0; i < unik.length; i += 1000) {
    const r = await prisma.wristband.createMany({ data: unik.slice(i, i + 1000).map((qr) => ({ qr })), skipDuplicates: true });
    baru += r.count;
  }
  const duplikat = valid.length - baru;
  await catat({ type: "WRISTBAND_IMPORT", operator, station: "Stok gelang", notes: `${baru} baru, ${duplikat} duplikat, ${salah} tidak valid` });
  return { baru, duplikat, salah };
}

// Gelang yang sudah ASSIGNED boleh di-VOID (misalnya hilang). Keputusan user 8 Des 2026: gelang hilang tidak
// diganti. Tiketnya tetap tercatat sudah ditukar (participantId tidak dilepas), jadi tidak bisa ditukar lagi.
export async function voidGelang(qrMentah: string, alasan: string, operator: string) {
  const qr = bersihQr(qrMentah);
  const wb = await prisma.wristband.findUnique({ where: { qr } });
  if (!wb || wb.status === "VOID") return false;
  const r = await prisma.wristband.updateMany({ where: { id: wb.id, status: { not: "VOID" } }, data: { status: "VOID", voidReason: alasan || null, voidedAt: new Date(), voidedBy: operator } });
  if (r.count) await catat({ type: "WRISTBAND_VOID", operator, wristbandId: wb.id, participantId: wb.participantId, qr, station: "Stok gelang", notes: alasan || null });
  return r.count === 1;
}

// Label status pembayaran sesuai istilah brief klien.
export const BAYAR: Record<string, string> = { PAID: "PAID", PENDING: "PENDING", VERIFY: "PENDING (cek bukti)", EXPIRED: "FAILED (kedaluwarsa)", REJECTED: "FAILED (bukti ditolak)" };

export const AKTIVITAS: Record<string, string> = {
  REDEEM: "Tukar gelang", REDEEM_REJECT: "Tukar ditolak", ADDON_PICKUP: "Add on diserahkan",
  CHECKIN: "Check-in", CHECKIN_DUPLICATE: "Scan ulang (sudah masuk)", CHECKIN_INVALID: "Gate ditolak",
  LUCKY_REGISTER: "Daftar lucky draw", LUCKY_REJECT: "Lucky draw ditolak", DRAW_WIN: "Menang undian",
  WRISTBAND_IMPORT: "Impor gelang", WRISTBAND_VOID: "Gelang di-VOID",
};
