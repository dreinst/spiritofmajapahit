import { WA_NOMOR } from "@/lib/kontak";

// Kontak panitia untuk situs Negoro Aone: nomor dan email sama dengan panitia bersama, label pesannya Negoro.
export const waNegoro = (pesan = "Halo panitia, saya ingin bertanya tentang Negoro Aone.") => `https://wa.me/${WA_NOMOR}?text=${encodeURIComponent(`[Negoro Aone] ${pesan}`)}`;
