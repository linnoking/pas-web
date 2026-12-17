import { LoadingState } from "@/components/states/States";

export default function OnboardingLoading() {
  return (
    <main className="onb">
      <LoadingState rows={2} label="Memuat formulir profil usaha" />
    </main>
  );
}
