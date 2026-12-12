import type { Metadata } from "next";
import AuthScreen from "@/components/auth/AuthScreen";
import "@/components/auth/auth.css";

export const metadata: Metadata = {
  title: "Masuk — PAS",
  description: "Masuk ke panel produksi PAS untuk mengelola saran porsi harian.",
};

export default function LoginPage() {
  return <AuthScreen mode="login" />;
}
