import { readFileSync } from "node:fs";
import path from "node:path";
import { contracts } from "sablier/evm";
import { describe, expect, it } from "vitest";
import lockupEvents from "../../../events/lockup.js";

const FAILED_WITHDRAWAL = "InvalidWithdrawalInWithdrawMultiple";
const lockupByVersion = lockupEvents[contracts.names.SABLIER_LOCKUP];

function emitsFailedWithdrawal(version: string): boolean {
  const abiPath = path.resolve(
    import.meta.dirname,
    "../../../node_modules/sablier/abi/lockup",
    version,
    "SablierLockup.json"
  );
  const abi = JSON.parse(readFileSync(abiPath, "utf8")) as Array<{ name?: string; type: string }>;
  return abi.some((item) => item.type === "event" && item.name === FAILED_WITHDRAWAL);
}

const versions = Object.keys(lockupByVersion).filter(emitsFailedWithdrawal);

describe("Analytics fee events", () => {
  it("finds Lockup releases with failed-withdrawal events", () => {
    expect(versions.length).toBeGreaterThan(0);
  });

  // A `withdrawMultiple` whose withdrawals all fail keeps the fee and emits only this event.
  it.each(versions)("indexes failed withdrawals in Lockup %s", (version) => {
    const events = lockupByVersion[version as keyof typeof lockupByVersion] ?? [];
    expect(events).toContainEqual(
      expect.objectContaining({ eventName: FAILED_WITHDRAWAL, indexers: ["analytics"] })
    );
  });
});
