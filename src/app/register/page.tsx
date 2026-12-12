import type { Metadata } from "next";
import AuthScreen from "@/components/auth/AuthScreen";
import "@/components/auth/auth.css";

export const metadata: Metadata = {
  title: "Daftar — PAS",
  description:
    "Daftarkan usaha makananmu di PAS untuk merencanakan produksi yang lebih pas.",
};

export default function RegisterPage() {
  return <AuthScreen mode="register" />;
}
