/**
 * @see https://github.com/sablier-labs/lockup/blob/main/CHANGELOG.md
 */
import type { Sablier } from "sablier";
import { contracts } from "sablier/evm";
import type { Indexer, Model } from "../src/types.js";
import { erc721 } from "./common/erc721.js";

const DEFAULT_INDEXERS: Indexer.Target[] = ["streams", "analytics"];

function get(
  version: Sablier.Version.Lockup,
  contractName: string,
  eventName: string,
  indexers: Indexer.Target[] = DEFAULT_INDEXERS
): Model.Event {
  return {
    contractName,
    eventName,
    indexers,
    protocol: "lockup",
    version,
  };
}

function dynamic(version: Sablier.Version.Lockup): Model.Event[] {
  const contractName = contracts.names.SABLIER_V2_LOCKUP_DYNAMIC;
  return [
    ...erc721("lockup", DEFAULT_INDEXERS, version, contractName),
    get(version, contractName, "CancelLockupStream"),
    get(version, contractName, "CreateLockupDynamicStream"),
    get(version, contractName, "RenounceLockupStream"),
    get(version, contractName, "WithdrawFromLockupStream"),
  ];
}

function linear(version: Sablier.Version.Lockup): Model.Event[] {
  const contractName = contracts.names.SABLIER_V2_LOCKUP_LINEAR;
  return [
    ...erc721("lockup", DEFAULT_INDEXERS, version, contractName),
    get(version, contractName, "CancelLockupStream"),
    get(version, contractName, "CreateLockupLinearStream"),
    get(version, contractName, "RenounceLockupStream"),
    get(version, contractName, "WithdrawFromLockupStream"),
  ];
}

function tranched(version: Sablier.Version.Lockup): Model.Event[] {
  const contractName = contracts.names.SABLIER_V2_LOCKUP_TRANCHED;
  return [
    ...erc721("lockup", DEFAULT_INDEXERS, version, contractName),
    get(version, contractName, "CancelLockupStream"),
    get(version, contractName, "CreateLockupTranchedStream"),
    get(version, contractName, "RenounceLockupStream"),
    get(version, contractName, "WithdrawFromLockupStream"),
  ];
}

function lockup(version: Sablier.Version.Lockup): Model.Event[] {
  const contractName = contracts.names.SABLIER_LOCKUP;
  return [
    ...erc721("lockup", DEFAULT_INDEXERS, version, contractName),
    get(version, contractName, "CancelLockupStream"),
    get(version, contractName, "CreateLockupDynamicStream"),
    get(version, contractName, "CreateLockupLinearStream"),
    get(version, contractName, "CreateLockupTranchedStream"),
    get(version, contractName, "RenounceLockupStream"),
    get(version, contractName, "WithdrawFromLockupStream"),
  ];
}

/**
 * A `withdrawMultiple` call whose withdrawals all fail emits only `InvalidWithdrawalInWithdrawMultiple`, yet the
 * contract keeps the fee sent with it. Only the Analytics indexer needs this event.
 */
function payableLockup(version: Sablier.Version.Lockup): Model.Event[] {
  const contractName = contracts.names.SABLIER_LOCKUP;
  return [
    ...lockup(version),
    get(version, contractName, "InvalidWithdrawalInWithdrawMultiple", ["analytics"]),
  ];
}

/**
 * Lockup v2.0 had a `CollectFees` event that is indexed only in the Analytics indexer.
 */
function lockupV2_0(): Model.Event[] {
  const contractName = contracts.names.SABLIER_LOCKUP;
  return [...payableLockup("v2.0"), get("v2.0", contractName, "CollectFees", ["analytics"])];
}

const lockupEvents: Model.EventMap = {
  [contracts.names.SABLIER_V2_LOCKUP_DYNAMIC]: {
    "v1.0": dynamic("v1.0"),
    "v1.1": dynamic("v1.1"),
    "v1.2": dynamic("v1.2"),
  },
  [contracts.names.SABLIER_V2_LOCKUP_LINEAR]: {
    "v1.0": linear("v1.0"),
    "v1.1": linear("v1.1"),
    "v1.2": linear("v1.2"),
  },
  [contracts.names.SABLIER_V2_LOCKUP_TRANCHED]: {
    "v1.2": tranched("v1.2"),
  },
  [contracts.names.SABLIER_LOCKUP]: {
    "v2.0": lockupV2_0(),
    "v3.0": payableLockup("v3.0"),
    "v4.0": payableLockup("v4.0"),
  },
} as const;

export default lockupEvents;
