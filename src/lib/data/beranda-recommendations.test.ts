import { describe, expect, it } from "vitest";
import {
  buildBerandaData,
  type BerandaData,
} from "@/components/beranda/beranda-data";
import {
  applyForecastRecommendations,
  applyStoredRecommendation,
} from "@/lib/data/beranda-recommendations";

describe("Beranda recommendations", () => {
  it("uses the forecast API hero menu and updates its linked production totals", () => {
    const data: BerandaData = {
      ...buildBerandaData(),
      isExampleData: false,
      planStockRows: [
        {
          id: "menu-a",
          menu: "Ayam Geprek",
          initials: "AG",
          planQty: 4,
          madeQty: null,
          sellBy: "hari ini",
          status: "Belum dicatat",
          tabs: ["today"],
        },
        {
          id: "menu-b",
          menu: "Es Teh",
          initials: "ET",
          planQty: 2,
          madeQty: null,
          sellBy: "hari ini",
          status: "Belum dicatat",
          tabs: ["today"],
        },
      ],
    };

    const result = applyForecastRecommendations(data, {
      hero_menu_id: "menu-b",
      menu_recommendations: [
        {
          menu_id: "menu-a",
          name: "Ayam Geprek",
          recommended_production: 30,
          explanation_text: "Mengikuti penjualan terakhir.",
        },
        {
          menu_id: "menu-b",
          name: "Es Teh",
          recommended_production: 45,
          explanation_text: "Saran dari data usaha.",
        },
      ],
    });

    expect(result.heroPlan.menuName).toBe("Es Teh");
    expect(result.heroPlan.portions).toBe(45);
    expect(result.heroPlan.otherMenus[0]?.portions).toBe(30);
    expect(result.metrics.planToday.value).toBe(75);
    expect(result.planStockRows.map((row) => row.planQty)).toEqual([30, 45]);
    expect(result.hasCurrentRecommendation).toBe(true);
    expect(result.tasks.find((task) => task.id === "t4")?.meta).toBe("Siap");
  });

  it("uses the saved recommendation when a current one is unavailable", () => {
    const data = buildBerandaData();
    const result = applyStoredRecommendation(
      data,
      {
        menuName: "Ayam Geprek",
        portions: 24,
        unit: "porsi",
        context: "Saran terakhir tersimpan.",
        otherMenus: [
          {
            id: "menu-b",
            name: "Es Teh",
            portions: 12,
            unit: "porsi",
            note: "Saran terakhir tersimpan.",
          },
        ],
      },
      75,
    );

    expect(result.heroPlan.portions).toBe(24);
    expect(result.metrics.planToday.value).toBe(75);
    expect(result.recommendationNotice).toMatch(/tersimpan di perangkat/i);
    expect(result.tasks.find((task) => task.id === "t4")?.meta).toBe("Tersimpan");
  });
});
