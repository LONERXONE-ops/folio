import type { Kysely } from "kysely";
import type { Database } from "@/lib/db/types";
import type { ActivitySource } from "@/types/folio";

export async function logActivity(
  db: Kysely<Database>,
  profileId: string,
  source: ActivitySource,
  action: string,
  meta: Record<string, unknown> = {}
): Promise<void> {
  try {
    await db
      .insertInto("activity_log")
      .values({
        profile_id: profileId,
        source,
        action,
        meta: JSON.stringify(meta),
      })
      .execute();
  } catch {
    // Non-fatal: activity logging must never block core user actions.
  }
}
