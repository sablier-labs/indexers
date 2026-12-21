/// <reference types="vite/client" />

import { mainnet, sei, sepolia, unichain } from "sablier/evm/chains";
import { describe, expect, it, vi } from "vitest";
import analytics from "../../envio/analytics/presets/blast.json" with { type: "json" };
import { loadBlastSnapshot } from "../../envio/common/blast.js";
import { envioChains } from "../../src/indexers/envio.js";
import { getIndexerEnvio } from "../../src/indexers/getters.js";

type Row = { id: string } & Record<string, unknown>;
type Registration = {
  where: (args: { chain: { id: number; startBlock: number } }) => unknown;
};
type Snapshot = Record<string, Row[]>;
type BlockHandler = (input: { block: { number: number }; context: object }) => Promise<void>;
const indexer = vi.hoisted(() => ({
  onBlock: vi.fn<(options: Registration, handler: BlockHandler) => void>(),
}));
vi.mock("envio", () => ({ indexer }));
vi.mock("../../envio/common/effects/index.js", () => ({ fetchBlockTimestamp: "blockTimestamp" }));

// Each public indexer has separate generated Envio types. Import its registration at runtime only.
const handlers = import.meta.glob("../../envio/{airdrops,streams}/handlers/indexer-info.ts");

const publicCounts = {
  airdrops: { Action: 4, Activity: 1, Asset: 2, Campaign: 2, Factory: 2, Tranche: 0 },
  streams: {
    Asset: 49,
    Contract: 6,
    DeprecatedStream: 0,
    FlowAction: 12,
    FlowBatch: 5,
    FlowBatcher: 0,
    FlowStream: 5,
    LockupAction: 9178,
    LockupBatch: 876,
    LockupBatcher: 13,
    LockupStream: 2564,
    Segment: 5210,
    Tranche: 3991,
  },
};

function counts(snapshot: Snapshot) {
  return Object.fromEntries(Object.entries(snapshot).map(([table, rows]) => [table, rows.length]));
}

describe("Blast retirement", () => {
  it("removes Blast from live Envio lookups and retains Sei and Unichain", () => {
    expect(envioChains.map(({ id }) => id)).not.toContain(81_457);
    for (const key of ["airdrops", "streams"] as const) {
      expect(getIndexerEnvio({ chainId: 81_457, indexer: key })).toBeUndefined();
      for (const chainId of [sei.id, unichain.id]) {
        expect(getIndexerEnvio({ chainId, indexer: key })).toBeDefined();
      }
    }
  });

  it.each(["airdrops", "streams"] as const)(
    "seeds %s only on the mainnet start block's final pass",
    async (key) => {
      await handlers[`../../envio/${key}/handlers/indexer-info.ts`]();
      const [{ where }, handler] = indexer.onBlock.mock.lastCall!;
      expect(where({ chain: { id: mainnet.id, startBlock: 123 } })).toEqual({
        block: { number: { _gte: 123, _lte: 123 } },
      });
      const snapshot: Snapshot = {};
      const stores = Object.fromEntries(
        Object.keys(publicCounts[key]).map((table) => {
          const rows: Row[] = [];
          snapshot[table] = rows;
          return [table, { set: (row: Row) => rows.push(row) }];
        })
      );
      const setInfo = vi.fn();
      const effect = vi.fn().mockResolvedValue(1n);
      const run = (id: number, isPreload: boolean) =>
        handler({
          block: { number: 123 },
          context: { ...stores, chain: { id }, effect, IndexerInfo: { set: setInfo }, isPreload },
        });

      await run(mainnet.id, true);
      await run(sepolia.id, false);
      expect(Object.values(snapshot).flat()).toHaveLength(0);
      await run(mainnet.id, false);
      expect(counts(snapshot)).toEqual(publicCounts[key]);
      expect(setInfo.mock.calls.map(([info]) => info.chainId)).toEqual([BigInt(sepolia.id), 1n]);
      expect(effect.mock.calls.map(([, input]) => input.chainId)).toEqual([sepolia.id, 1]);
      expect(snapshot.Asset[0]).toMatchObject({ chainId: 81_457n, decimals: 18n });
      if (key === "streams") {
        expect(snapshot.Asset.some((asset) => asset.symbol === "2")).toBe(true);
        expect(snapshot.FlowBatch[0].timestamp).toBeUndefined();
        expect(snapshot.LockupAction[0].hash).toBe(
          "0x000019ce947249d59ea3def57dd96d7fc7a609005aa34ebafd0140c71e06a271"
        );
      } else {
        expect(snapshot.Activity[0].amount).toBe(100_000_000_000_000_000_000n);
        expect(snapshot.Action[0].campaign_id).toBe(snapshot.Activity[0].campaign_id);
      }
    }
  );

  it("keeps analytics scalars and relationship IDs in their original Envio types", () => {
    const data = loadBlastSnapshot<Snapshot>(analytics);
    expect(counts(data)).toEqual({
      AirdropCampaign: 3,
      CallTrace: 56,
      CustomFee: 0,
      FeeCollection: 5,
      FeeLedger: 2,
      FeeTransaction: 65,
      User: 2165,
      UserTransaction: 11_147,
    });
    expect(data.FeeTransaction[0]).toMatchObject({
      amount: 400_000_000_000_000n,
      amountDisplay: "0.0004",
      dailyCryptoFees_id: "2025-12-16_ETH",
      source: "TX_VALUE",
      timestamp: new Date("2025-12-16T20:28:05Z"),
    });
    expect(data.CallTrace[0].value).toBe("0");
  });
});
