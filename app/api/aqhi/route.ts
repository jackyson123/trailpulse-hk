import { getAqhi } from "@/lib/aqhi";

export const dynamic = "force-dynamic";
export const revalidate = 0;
export const fetchCache = "force-no-store";

/**
 * Latest EPD AQHI (hourly RSS). The payload itself says whether it is
 * fresh, stale (last-good copy) or an error with no readings, so the
 * client never has to guess whether the air data is live.
 */
export async function GET() {
  const data = await getAqhi();
  return Response.json(data, {
    headers: {
      "Cache-Control": "no-store, max-age=0",
      "CDN-Cache-Control": "no-store",
    },
  });
}
