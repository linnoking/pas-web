import type { Metadata } from "next";
import MenuManager from "@/components/usaha/MenuManager";

export const metadata: Metadata = {
  title: "Menu dan parameter bisnis — PAS",
  description:
    "Atur harga, modal, masa jual, kapasitas, dan status menu yang dipakai PAS.",
};

export default function MenuPage() {
  return <MenuManager />;
}
