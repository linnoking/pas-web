import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { buildRecommendPayload } from "@/lib/ml/payload";
import { weatherRecordSchema } from "@/lib/ml/schemas";
import { createClient } from "@/lib/supabase/server";
import {
  buildRateLimitHeaders,
  extractClientKey,
  recommendRateLimiter,
} from "@/lib/security/rate-limit";
import { requestRecommendationsWithWeatherRecovery } from "@/lib/weather/service";

const routeBodySchema = z.object({
  targetDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "targetDate harus berformat YYYY-MM-DD"),
  businessId: z
    .string()
    .regex(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
      "businessId tidak valid",
    )
    .optional(),
  weather: weatherRecordSchema.nullable().optional(),
});

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  const userId = claimsData?.claims?.sub;

  if (!userId) {
    return NextResponse.json(
      { error: "Autentikasi diperlukan untuk meminta rekomendasi." },
      { status: 401 },
    );
  }

  const rateLimit = recommendRateLimiter.check(
    extractClientKey(userId, request.headers),
  );
  const rateLimitHeaders = buildRateLimitHeaders(rateLimit);
  if (!rateLimit.allowed) {
    return NextResponse.json(
      {
        error: "Terlalu banyak permintaan rekomendasi. Coba lagi sebentar lagi.",
        retryAfterSeconds: rateLimit.retryAfterSeconds,
      },
      {
        status: 429,
        headers: {
          "Cache-Control": "private, no-store",
          ...rateLimitHeaders,
        },
      },
    );
  }

  let bodyJson: unknown;
  try {
    bodyJson = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Body request harus berupa JSON yang valid." },
      { status: 400 },
    );
  }

  const parsedBody = routeBodySchema.safeParse(bodyJson);
  if (!parsedBody.success) {
    return NextResponse.json(
      {
        error: "Parameter permintaan tidak valid.",
        details: parsedBody.error.flatten().fieldErrors,
      },
      { status: 400 },
    );
  }

  const { targetDate, businessId, weather } = parsedBody.data;

  const businessQuery = supabase
    .from("businesses")
    .select("*")
    .order("created_at", { ascending: true })
    .limit(1);

  const { data: businesses, error: bizErr } = businessId
    ? await businessQuery.eq("id", businessId)
    : await businessQuery;

  if (bizErr) {
    return NextResponse.json(
      { error: "Gagal membaca profil usaha dari database." },
      { status: 500 },
    );
  }

  const business = businesses?.[0];
  if (!business) {
    return NextResponse.json(
      { error: "Profil usaha tidak ditemukan untuk akun ini." },
      { status: 404 },
    );
  }

  const [{ data: menus, error: menusErr }, { data: dailyLogs, error: logsErr }] =
    await Promise.all([
      supabase
        .from("menus")
        .select("*")
        .eq("business_id", business.id)
        .eq("is_active", true)
        .order("created_at", { ascending: true }),
      supabase
        .from("daily_logs")
        .select("*")
        .eq("business_id", business.id)
        .lt("log_date", targetDate)
        .order("log_date", { ascending: true }),
    ]);

  if (menusErr || logsErr) {
    return NextResponse.json(
      { error: "Gagal memuat daftar menu atau riwayat catatan harian." },
      { status: 500 },
    );
  }

  if (!menus || menus.length === 0) {
    return NextResponse.json(
      { error: "Tambahkan minimal satu menu aktif sebelum meminta saran produksi." },
      { status: 400 },
    );
  }

  const payload = buildRecommendPayload({
    business,
    menus,
    dailyLogs: dailyLogs ?? [],
    targetDate,
    weather: weather ?? null,
  });

  const result = await requestRecommendationsWithWeatherRecovery(payload);
  return NextResponse.json(result, {
    status: 200,
    headers: {
      "Cache-Control": "private, no-store",
      ...rateLimitHeaders,
    },
  });
}
