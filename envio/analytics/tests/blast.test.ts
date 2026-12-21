import { describe, expect, it, vi } from "vitest";
import type { Entity, HandlerContext } from "../bindings.js";
import { initializeBlastData } from "../presets/blast.js";
import { trackMonthlyActiveUser } from "../store/entity-users-active-monthly.js";

const TOTAL_WEI = 28_901_411_090_363_690n;
const MAY_USER = "0x0000db5c8b030ae20308ac975898e09741e70000";

function table<T extends { id: string }>() {
  const rows = new Map<string, T>();
  return {
    getWhere: vi.fn(({ id }: { id: { _in: string[] } }) => {
      const ids = new Set(id._in);
      return Promise.resolve([...rows.values()].filter((row) => ids.has(row.id)));
    }),
    get: async (id: string) => rows.get(id),
    rows,
    set: (row: T) => {
      rows.set(row.id, row);
    },
  };
}

function setup() {
  const tables = {
    AirdropCampaign: table<Entity<"AirdropCampaign">>(),
    CallTrace: table<Entity<"CallTrace">>(),
    CryptoFeesDaily: table<Entity<"CryptoFeesDaily">>(),
    CustomFee: table<Entity<"CustomFee">>(),
    FeeCollection: table<Entity<"FeeCollection">>(),
    FeeCollectionDaily: table<Entity<"FeeCollectionDaily">>(),
    FeeLedger: table<Entity<"FeeLedger">>(),
    FeeTransaction: table<Entity<"FeeTransaction">>(),
    FiatFeesDaily: table<Entity<"FiatFeesDaily">>(),
    User: table<Entity<"User">>(),
    UserActivityMonth: table<Entity<"UserActivityMonth">>(),
    UsersActiveMonthly: table<Entity<"UsersActiveMonthly">>(),
    UserTransaction: table<Entity<"UserTransaction">>(),
  };
  return { context: tables as unknown as HandlerContext, tables };
}

function amountSum(rows: Map<string, { amount: bigint }>) {
  return [...rows.values()].reduce((sum, row) => sum + row.amount, 0n);
}

describe("Blast analytics preset", () => {
  it("restores production history and reconciled ledgers without effects or repricing", async () => {
    const { context, tables } = setup();
    await initializeBlastData(context);

    expect(tables.AirdropCampaign.rows.size).toBe(3);
    expect(tables.CallTrace.rows.size).toBe(56);
    expect([...tables.CallTrace.rows.values()].every((trace) => trace.value === "0")).toBe(true);
    expect(tables.User.rows.size).toBe(2165);
    expect(tables.UserTransaction.rows.size).toBe(11_147);
    expect(tables.UserActivityMonth.rows.size).toBe(4897);
    expect(tables.UsersActiveMonthly.rows.size).toBe(32);
    expect(tables.UserActivityMonth.getWhere).toHaveBeenCalledOnce();
    expect(tables.UserActivityMonth.rows.get(`${MAY_USER}_2024-05`)).toMatchObject({
      firstActivityTimestamp: new Date("2024-05-01T21:29:25Z"),
      userAddress: MAY_USER,
    });

    expect(tables.FeeTransaction.rows.size).toBe(65);
    expect(tables.FeeCollection.rows.size).toBe(5);
    expect([...tables.FeeCollection.rows.values()].every((tx) => tx.unattributed === 0n)).toBe(
      true
    );
    expect(amountSum(tables.FeeTransaction.rows)).toBe(TOTAL_WEI);
    expect(amountSum(tables.FeeCollection.rows)).toBe(TOTAL_WEI);
    expect(tables.FeeLedger.rows.size).toBe(2);
    expect(
      tables.FeeLedger.rows.get("81457_0xdbb6e9653d7e41766712db22eb08ed3f21009fdd")
    ).toMatchObject({
      attributed: 26_867_582_239_017_464n,
      collected: 26_867_582_239_017_464n,
    });
    expect(
      tables.FeeLedger.rows.get("81457_0xf71f816fda7c2f26fe3187290b74012815f16da9")
    ).toMatchObject({
      attributed: 2_033_828_851_346_226n,
      collected: 2_033_828_851_346_226n,
    });
    expect(tables.CryptoFeesDaily.rows.size).toBe(16);
    expect(tables.FiatFeesDaily.rows.size).toBe(16);
    expect(tables.FeeCollectionDaily.rows.size).toBe(4);
    expect(amountSum(tables.CryptoFeesDaily.rows)).toBe(TOTAL_WEI);
    expect(amountSum(tables.FeeCollectionDaily.rows)).toBe(TOTAL_WEI);
    // The 20 transactions' rounded values sum to 1360 pence and 1820 cents.
    expect(tables.FiatFeesDaily.rows.get("2026-05-12")).toMatchObject({
      amountDisplayGBP: "13.50147902313903",
      amountDisplayUSD: "18.25805008299091",
      amountGBP: 1350n,
      amountUSD: 1826n,
      dateTimestamp: new Date("2026-05-12"),
    });
  });

  it("merges same-day fees and sweeps with other chains exactly once", async () => {
    const { context, tables } = setup();
    const date = "2025-12-16";
    tables.FiatFeesDaily.set({
      amountDisplayGBP: "1.006",
      amountDisplayUSD: "2.006",
      amountGBP: 101n,
      amountUSD: 201n,
      date,
      dateTimestamp: new Date(date),
      id: date,
    });
    tables.CryptoFeesDaily.set({
      amount: 1n,
      amountDisplay: "0.000000000000000001",
      currency: "ETH",
      dailyFiatFees_id: date,
      date,
      dateTimestamp: new Date(date),
      id: `${date}_ETH`,
    });
    tables.FeeCollectionDaily.set({
      amount: 2n,
      amountDisplay: "0.000000000000000002",
      currency: "ETH",
      date: "2025-07-09",
      dateTimestamp: new Date("2025-07-09"),
      id: "2025-07-09_ETH",
    });
    await initializeBlastData(context);
    await initializeBlastData(context);

    expect(amountSum(tables.CryptoFeesDaily.rows)).toBe(TOTAL_WEI + 1n);
    expect(amountSum(tables.FeeCollectionDaily.rows)).toBe(TOTAL_WEI + 2n);
    expect(tables.FiatFeesDaily.rows.get(date)).toMatchObject({
      amountDisplayGBP: "18.583150728515424",
      amountDisplayUSD: "25.624417433906176",
      amountGBP: 1858n,
      amountUSD: 2562n,
    });
    expect(tables.CryptoFeesDaily.rows.get(`${date}_ETH`)).toMatchObject({
      amount: 8_000_000_000_000_001n,
      amountDisplay: "0.008000000000000001",
    });
    expect(tables.FeeCollectionDaily.rows.get("2025-07-09_ETH")).toMatchObject({
      amount: 10_632_187_535_281_119n,
      amountDisplay: "0.010632187535281119",
    });
  });

  it("counts each address once per month and keeps the earliest activity in either arrival order", async () => {
    const { context, tables } = setup();
    const month = "2024-05";
    const id = `${MAY_USER}_${month}`;
    tables.UsersActiveMonthly.set({
      count: 2n,
      id: month,
      month,
      monthTimestamp: new Date("2024-05-01"),
    });
    tables.UserActivityMonth.set({
      firstActivityTimestamp: new Date("2024-05-20"),
      id,
      month,
      userAddress: MAY_USER,
    });
    await initializeBlastData(context);
    expect(tables.UserActivityMonth.rows.get(id)?.firstActivityTimestamp).toEqual(
      new Date("2024-05-01T21:29:25Z")
    );
    const earlier = new Date("2024-05-01T09:00:00Z");
    await trackMonthlyActiveUser(
      context,
      {
        block: { hash: "0x1", number: 1, timestamp: earlier.getTime() / 1000 },
        chainId: 1,
        logIndex: 0,
        params: {},
        srcAddress: MAY_USER,
        transaction: { from: MAY_USER, hash: "0x2", to: MAY_USER, transactionIndex: 0, value: 0n },
      },
      MAY_USER.toUpperCase()
    );
    await initializeBlastData(context);
    expect(tables.UserActivityMonth.rows.get(id)?.firstActivityTimestamp).toEqual(earlier);
    expect(tables.UsersActiveMonthly.rows.get(month)?.count).toBe(523n);
  });

  it("aborts before writing rows if a shared table cannot be read", async () => {
    const { context, tables } = setup();
    tables.UserActivityMonth.getWhere.mockRejectedValueOnce(new Error("Read failed"));
    await expect(initializeBlastData(context)).rejects.toThrow("Read failed");
    for (const store of Object.values(tables)) {
      expect(store.rows.size).toBe(0);
    }
  });
});
