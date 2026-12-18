import type {
  BerandaData,
  HeroMenuItem,
} from "@/components/beranda/beranda-data";
import type { ForecastResponse } from "@/lib/ml/schemas";

type Recommendation = Pick<
  ForecastResponse["menu_recommendations"][number],
  "menu_id" | "name" | "recommended_production" | "explanation_text"
> &
  Partial<
    Pick<
      ForecastResponse["menu_recommendations"][number],
      "predicted_sales" | "current_inventory_qty"
    >
  >;

function buildShortContext(item: Recommendation): string {
  const predicted =
    typeof item.predicted_sales === "number" ? item.predicted_sales : null;
  const inventory =
    typeof item.current_inventory_qty === "number"
      ? item.current_inventory_qty
      : null;

  if (item.recommended_production === 0 && inventory !== null && inventory > 0) {
    return predicted !== null
      ? `Stok lama masih ${inventory} porsi · perkiraan terjual ${predicted} porsi.`
      : `Stok lama masih ${inventory} porsi, belum perlu produksi tambahan.`;
  }

  if (predicted !== null) {
    return inventory !== null && inventory > 0
      ? `Perkiraan terjual ${predicted} porsi · sudah memperhitungkan stok ${inventory} porsi.`
      : `Perkiraan terjual ${predicted} porsi berdasarkan pola penjualan & cuaca.`;
  }

  const firstSentence = item.explanation_text.split(/(?<=[.!?])\s+/)[0] ?? "";
  return firstSentence.length > 100
    ? `${firstSentence.slice(0, 97).trimEnd()}...`
    : firstSentence || item.explanation_text;
}

export function applyForecastRecommendations(
  data: BerandaData,
  forecast: {
    hero_menu_id?: string | null;
    menu_recommendations: ReadonlyArray<Recommendation>;
  },
): BerandaData {
  const recommendations = forecast.menu_recommendations;
  if (recommendations.length === 0) return data;

  const ranked = [...recommendations].sort(
    (left, right) =>
      right.recommended_production - left.recommended_production,
  );
  const primary =
    recommendations.find((item) => item.menu_id === forecast.hero_menu_id) ??
    ranked[0];
  if (!primary) return data;

  const otherMenus: HeroMenuItem[] = ranked
    .filter((item) => item.menu_id !== primary.menu_id)
    .slice(0, 3)
    .map((item) => ({
      id: item.menu_id,
      name: item.name,
      portions: item.recommended_production,
      unit: "porsi",
      note: buildShortContext(item),
    }));
  const recommendationByMenu = new Map(
    recommendations.map((item) => [item.menu_id, item]),
  );
  const totalRecommended = recommendations.reduce(
    (total, item) => total + item.recommended_production,
    0,
  );

  return {
    ...data,
    hasCurrentRecommendation: true,
    recommendationNotice: null,
    heroPlan: {
      menuName: primary.name,
      portions: primary.recommended_production,
      unit: "porsi",
      context: buildShortContext(primary),
      otherMenus,
    },
    metrics: {
      ...data.metrics,
      planToday: {
        ...data.metrics.planToday,
        value: totalRecommended,
        chip: "Saran terbaru",
      },
    },
    planStockRows: data.planStockRows.map((row) => {
      const recommendation = recommendationByMenu.get(row.id);
      return recommendation
        ? { ...row, planQty: recommendation.recommended_production }
        : row;
    }),
    tasks: data.tasks.map((task) =>
      task.id === "t4"
        ? {
            ...task,
            meta: "Siap",
            desc: "Rekomendasi produksi terbaru sudah tersedia",
            percent: 100,
          }
        : task,
    ),
  };
}

export function applyStoredRecommendation(
  data: BerandaData,
  heroPlan: BerandaData["heroPlan"],
  totalRecommended?: number,
): BerandaData {
  const savedTotal =
    totalRecommended ??
    heroPlan.portions +
    heroPlan.otherMenus.reduce((total, item) => total + item.portions, 0);
  const savedQuantities = new Map(
    [
      {
        name: heroPlan.menuName,
        portions: heroPlan.portions,
      },
      ...heroPlan.otherMenus,
    ].map((item) => [item.name.trim().toLowerCase(), item.portions]),
  );

  return {
    ...data,
    recommendationNotice:
      "Rekomendasi terakhir tersimpan di perangkat ini; data belum diperbarui.",
    heroPlan,
    metrics: {
      ...data.metrics,
      planToday: {
        ...data.metrics.planToday,
        value: savedTotal,
        chip: "Saran tersimpan",
      },
    },
    planStockRows: data.planStockRows.map((row) => {
      const portions = savedQuantities.get(row.menu.trim().toLowerCase());
      return portions === undefined ? row : { ...row, planQty: portions };
    }),
    tasks: data.tasks.map((task) =>
      task.id === "t4"
        ? {
            ...task,
            meta: "Tersimpan",
            desc: "Menampilkan rekomendasi terakhir dari perangkat",
            percent: 100,
          }
        : task,
    ),
  };
}

