import {
  buildBerandaData,
  type BerandaData,
} from "@/components/beranda/beranda-data";

/**
 * Single seam for the Beranda data source.
 *
 * TODO: sambungkan ke Supabase dan API rekomendasi (LOM-17)
 */
export async function loadDashboardData(): Promise<BerandaData> {
  return buildBerandaData();
}
