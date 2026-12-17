import { NextResponse, type NextRequest } from "next/server";
import {
  getAuthenticatedContext,
  getPrimaryBusiness,
  PRIVATE_NO_STORE_HEADERS,
} from "@/lib/data/context";
import { buildDemoHasilSnapshot } from "@/lib/hasil";

const achievementDefinitions = buildDemoHasilSnapshot(7).achievements;

async function getAchievements(
  supabase: NonNullable<Awaited<ReturnType<typeof getAuthenticatedContext>>>["supabase"],
  businessId: string,
) {
  return supabase
    .from("achievements")
    .select("metric_type, title, description, metric_value, unlocked_at")
    .eq("business_id", businessId)
    .order("created_at", { ascending: true });
}

export async function GET() {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    return NextResponse.json(
      { error: "Autentikasi diperlukan." },
      { status: 401, headers: PRIVATE_NO_STORE_HEADERS },
    );
  }

  const { business, error: businessError } = await getPrimaryBusiness(
    ctx.supabase,
  );
  if (businessError) {
    return NextResponse.json(
      { error: "Gagal memeriksa usaha." },
      { status: 500, headers: PRIVATE_NO_STORE_HEADERS },
    );
  }
  if (!business) {
    return NextResponse.json(
      { achievements: [] },
      { status: 200, headers: PRIVATE_NO_STORE_HEADERS },
    );
  }

  const { data, error } = await getAchievements(ctx.supabase, business.id);
  if (error) {
    return NextResponse.json(
      { error: "Gagal memuat pencapaian." },
      { status: 500, headers: PRIVATE_NO_STORE_HEADERS },
    );
  }
  return NextResponse.json(
    { achievements: data ?? [] },
    { status: 200, headers: PRIVATE_NO_STORE_HEADERS },
  );
}

export async function POST(request: NextRequest) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    return NextResponse.json(
      { error: "Autentikasi diperlukan." },
      { status: 401, headers: PRIVATE_NO_STORE_HEADERS },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Body request harus berupa JSON yang valid." },
      { status: 400, headers: PRIVATE_NO_STORE_HEADERS },
    );
  }
  if (
    !body ||
    typeof body !== "object" ||
    !("unlockedIds" in body) ||
    !Array.isArray(body.unlockedIds) ||
    body.unlockedIds.length > achievementDefinitions.length ||
    body.unlockedIds.some(
      (id) =>
        typeof id !== "string" ||
        !achievementDefinitions.some((item) => item.id === id),
    )
  ) {
    return NextResponse.json(
      { error: "Daftar pencapaian tidak valid." },
      { status: 400, headers: PRIVATE_NO_STORE_HEADERS },
    );
  }

  const unlockedIds = [...new Set(body.unlockedIds as string[])];
  const { business, error: businessError } = await getPrimaryBusiness(
    ctx.supabase,
  );
  if (businessError) {
    return NextResponse.json(
      { error: "Gagal memeriksa usaha." },
      { status: 500, headers: PRIVATE_NO_STORE_HEADERS },
    );
  }
  if (!business) {
    return NextResponse.json(
      { error: "Profil usaha tidak ditemukan." },
      { status: 404, headers: PRIVATE_NO_STORE_HEADERS },
    );
  }

  const { data: existing, error: findError } = await getAchievements(
    ctx.supabase,
    business.id,
  );
  if (findError) {
    return NextResponse.json(
      { error: "Gagal memeriksa pencapaian." },
      { status: 500, headers: PRIVATE_NO_STORE_HEADERS },
    );
  }

  const unlockedAt = new Date().toISOString();
  for (const id of unlockedIds) {
    const definition = achievementDefinitions.find((item) => item.id === id);
    if (!definition) continue;
    const stored = existing?.find((item) => item.metric_type === id);
    const values = {
      title: definition.title,
      description: definition.desc,
      metric_type: id,
      metric_value: 1,
      unlocked_at: stored?.unlocked_at ?? unlockedAt,
    };

    const { error } = stored
      ? await ctx.supabase
          .from("achievements")
          .update(values)
          .eq("business_id", business.id)
          .eq("metric_type", id)
      : await ctx.supabase.from("achievements").insert({
          business_id: business.id,
          ...values,
        });
    if (error) {
      return NextResponse.json(
        { error: "Gagal menyimpan pencapaian." },
        { status: 500, headers: PRIVATE_NO_STORE_HEADERS },
      );
    }
  }

  const { data, error } = await getAchievements(ctx.supabase, business.id);
  if (error) {
    return NextResponse.json(
      { error: "Pencapaian tersimpan, tetapi gagal dimuat ulang." },
      { status: 500, headers: PRIVATE_NO_STORE_HEADERS },
    );
  }
  return NextResponse.json(
    { achievements: data ?? [] },
    { status: 200, headers: PRIVATE_NO_STORE_HEADERS },
  );
}
