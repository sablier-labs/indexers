import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import type { Entity, EntityName } from "envio";

/** Only explicitly tagged GraphQL scalars are converted. IDs and numeric strings stay strings. */
export function loadBlastSnapshot<T>(file: URL): T {
  return JSON.parse(gunzipSync(readFileSync(file)).toString("utf8"), (_, value) => {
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
export function restorePublicBlast(stores: Stores, file: URL) {
  const snapshot = loadBlastSnapshot<{ [K in Table]: Entity<K>[] }>(file);
  function restore<K extends Table>(table: K) {
    for (const row of snapshot[table]) {
      stores[table].set(row);
    }
  }
  for (const table of Object.keys(snapshot) as Table[]) {
    restore(table);
  }
}
