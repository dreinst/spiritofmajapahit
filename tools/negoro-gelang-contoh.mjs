// Mengisi stok gelang contoh Negoro Aone untuk uji lokal: node tools/negoro-gelang-contoh.mjs [jumlah]
// Hanya jalan ke database lokal (127.0.0.1 / localhost) dan tidak pernah dipanggil otomatis saat build atau deploy.
import "dotenv/config";
import { randomInt } from "node:crypto";
import pg from "pg";
const url = process.env.DATABASE_URL ?? "";
if (!/@(127\.0\.0\.1|localhost)(:\d+)?\//.test(url) || process.env.NODE_ENV === "production") { console.error("ditolak: hanya untuk database lokal"); process.exit(1); }
const n = Math.min(5000, Number(process.argv[2]) || 50);
const A = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
const qr = () => "WB-" + Array.from({ length: 8 }, () => A[randomInt(A.length)]).join("");
const c = new pg.Client({ connectionString: url }); await c.connect();
let baru = 0;
for (let i = 0; i < n; i++) {
  const r = await c.query(`insert into "Wristband"(id, qr) values ($1,$2) on conflict (qr) do nothing`, ["wb_" + Date.now().toString(36) + i, qr()]);
  baru += r.rowCount;
}
await c.end(); console.log("gelang contoh baru:", baru);
