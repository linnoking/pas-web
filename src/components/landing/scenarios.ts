export const SCENARIO_EVENT = "pas:scenario-change";

export type Scenario = "cerah" | "hujan-ringan" | "hujan-deras";

export const SCENARIOS: ReadonlyArray<{
  id: Scenario;
  label: string;
  value: number;
}> = [
  { id: "cerah", label: "Cerah", value: 91 },
  { id: "hujan-ringan", label: "Hujan ringan", value: 82 },
  { id: "hujan-deras", label: "Hujan deras", value: 73 },
];

export const SCENARIO_VALUES: Record<Scenario, number> = {
  cerah: 91,
  "hujan-ringan": 82,
  "hujan-deras": 73,
};

export function isScenario(value: unknown): value is Scenario {
  return SCENARIOS.some((scenario) => scenario.id === value);
}
