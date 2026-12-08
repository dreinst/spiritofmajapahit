import LuckyClient from "@/components/negoro/LuckyClient";
import { requireAdmin, SCAN } from "@/lib/admin-auth";
import { MIN_ZONA } from "@/lib/negoro";
import { getSettings } from "@/lib/settings";

export const metadata = { title: "Lucky draw" };

export default async function Lucky() {
  const [a, s] = await Promise.all([requireAdmin(SCAN), getSettings()]);
  return <LuckyClient who={a.username} home={a.role !== "petugas"} zona={s.zonaNegoro} min={MIN_ZONA} />;
}
