import TukarClient from "@/components/negoro/TukarClient";
import { requireAdmin, SCAN } from "@/lib/admin-auth";

export const metadata = { title: "Penukaran gelang" };

export default async function Tukar() {
  const a = await requireAdmin(SCAN);
  return <TukarClient who={a.username} home={a.role !== "petugas"} />;
}
