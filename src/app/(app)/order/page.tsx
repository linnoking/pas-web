import type { Metadata } from "next";
import OrderBoard from "@/components/order/OrderBoard";

export const metadata: Metadata = {
  title: "Order · PAS",
  description:
    "Catat order baru, pantau pesanan yang disiapkan, dan tandai order yang sudah selesai.",
};

export default function OrderPage() {
  return <OrderBoard />;
}
