import { NextResponse } from "next/server";
import { listCaseSummaries } from "@/lib/cases/server";

// Хэргүүдийн жагсаалт (зөвхөн нэр, тоглогчийн тоо). Нууц агуулга буцаахгүй.
export async function GET() {
  return NextResponse.json(await listCaseSummaries());
}
