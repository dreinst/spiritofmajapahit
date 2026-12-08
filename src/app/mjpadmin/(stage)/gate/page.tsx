import GateClient from "@/components/negoro/GateClient";
import { requireAdmin, SCAN } from "@/lib/admin-auth";
import { getSettings } from "@/lib/settings";

export const metadata = { title: "Gate masuk" };

export default async function Gate() {
  const [a, s] = await Promise.all([requireAdmin(SCAN), getSettings()]);
  return <GateClient who={a.username} home={a.role !== "petugas"} gates={s.gateNegoro} />;
}
