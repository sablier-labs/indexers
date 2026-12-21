import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
import { Kind, parse, print } from "graphql";

type ProductionExport = {
  meta: { chainId: number; isReady: boolean; progressBlock: number; sourceBlock: number };
  tables: Record<string, (Record<string, string | boolean | null> & { id: string })[]>;
};

const [, , directory] = process.argv;
const blastId = /(?:^|-)81457(?:$|-|_)/u;
assert(directory, "Usage: pnpm tsx scripts/snapshot-blast.ts <export-directory>");

for (const indexer of ["airdrops", "analytics", "streams"]) {
  const { meta, tables }: ProductionExport = JSON.parse(
    readFileSync(join(directory, `${indexer}.json`), "utf8")
  );
  assert(meta.chainId === 81_457 && meta.isReady && meta.progressBlock === 42_249_449);
  assert.equal(meta.progressBlock, meta.sourceBlock);

  const root = join("envio", indexer);
  const schema = parse(readFileSync(join(root, `${indexer}.graphql`), "utf8"));
  const entities = schema.definitions.filter((d) => d.kind === Kind.OBJECT_TYPE_DEFINITION);
  const snapshot: Record<string, unknown[]> = {};

  for (const table of Object.keys(tables).sort()) {
    if (table === "IndexerInfo" || table === "Watcher") {
      continue;
    }

    const fields = entities.find((e) => e.name.value === table)?.fields;
    assert(fields, `Unknown table ${table}`);
    const columns: { key: string; required: boolean; type: string }[] = [];
    for (const field of fields) {
      if (field.directives?.some((d) => d.name.value === "derivedFrom")) {
        continue;
      }
      const type = print(field.type).replace("!", "");
      const relation = entities.some((e) => e.name.value === type);
      columns.push({
        key: relation ? `${field.name.value}_id` : field.name.value,
        required: field.type.kind === Kind.NON_NULL_TYPE,
        type,
      });
    }

    const rows = tables[table].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
    assert.equal(new Set(rows.map((row) => row.id)).size, rows.length);
    snapshot[table] = rows.map((row) => {
      assert.match(row.id, blastId);
      assert(row.chainId === undefined || row.chainId === "81457");
      assert.equal(Object.keys(row).length, columns.length, `Unexpected columns in ${table}`);
      const entity: Record<string, unknown> = {};
      for (const { key, required, type } of columns) {
        const value = row[key];
        assert(value !== undefined && (!required || value !== null), `Missing ${table}.${key}`);
        if (value === null) {
          continue;
        }
        assert.equal(typeof value, type === "Boolean" ? "boolean" : "string", `${table}.${key}`);
        if (type === "BigInt") {
          entity[key] = { $bigint: value };
        } else if (type === "Timestamp") {
          entity[key] = { $timestamp: value };
        } else {
          entity[key] = value;
        }
      }
      return entity;
    });
  }

  const destination = indexer === "analytics" ? join(root, "presets") : root;
  // Envio Cloud packages imported JSON but omits standalone gzip files.
  const gzipBase64 = gzipSync(JSON.stringify(snapshot), { level: 9 }).toString("base64");
  writeFileSync(join(destination, "blast.json"), `${JSON.stringify({ gzipBase64 }, null, 2)}\n`);
}
