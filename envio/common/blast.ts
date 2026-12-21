import { gunzipSync } from "node:zlib";
import type { Entity, EntityName } from "envio";

type BlastSnapshot = { gzipBase64: string };

/** Only explicitly tagged GraphQL scalars are converted. IDs and numeric strings stay strings. */
export function loadBlastSnapshot<T>({ gzipBase64 }: BlastSnapshot): T {
  const json = gunzipSync(Buffer.from(gzipBase64, "base64")).toString("utf8");
  return JSON.parse(json, (_, value) => {
    if (value?.$bigint !== undefined) {
      return BigInt(value.$bigint);
    }
    if (value?.$timestamp !== undefined) {
      return new Date(value.$timestamp);
    }
    return value;
  });
}

type Table = Exclude<EntityName, "IndexerInfo" | "Watcher">;
type Stores = { [K in Table]: { set: (row: Entity<K>) => void } };

/** The public snapshots contain only chain-scoped entities with their original IDs. */
export function restorePublicBlast(stores: Stores, encoded: BlastSnapshot) {
  const snapshot = loadBlastSnapshot<{ [K in Table]: Entity<K>[] }>(encoded);
  function restore<K extends Table>(table: K) {
    for (const row of snapshot[table]) {
      stores[table].set(row);
    }
  }
  for (const table of Object.keys(snapshot) as Table[]) {
    restore(table);
  }
}
