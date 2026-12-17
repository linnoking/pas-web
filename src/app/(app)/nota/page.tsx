import type { Metadata } from "next";
import NotaMasuk from "@/components/nota/NotaMasuk";

export const metadata: Metadata = {
  title: "Nota masuk · PAS",
  description:
    "Catat isi nota secara manual, lampirkan foto sebagai pratinjau, dan tandai nota yang sudah dicatat.",
};

export default function NotaPage() {
  return <NotaMasuk />;
}
