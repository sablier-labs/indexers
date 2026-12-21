/**
 * @see {@link: file://./../analytics.graphql}
 */

import type { Sablier } from "sablier";
import { sablier } from "sablier";
import { formatEther } from "viem";
import type { Envio } from "../../common/bindings.js";
import { COMPTROLLER } from "../../common/constants.js";
import { getDate, getDateTimestamp, getTimestamp } from "../../common/time.js";
import type { Entity, HandlerContext } from "../bindings.js";
import { Id } from "../helpers/index.js";
import * as FeeLedger from "./entity-fee-ledger.js";

type Params = {
  admin: string;
  airdropCampaign: string | undefined;
  amount: bigint;
  protocol: Sablier.Protocol | typeof COMPTROLLER;
  skipLedger?: boolean;
};

type LoadedEntities = {
  feeCollection: Entity<"FeeCollectionDaily"> | undefined;
  feeCollectionId: string;
  feeCollectionTransaction: Entity<"FeeCollection"> | undefined;
  feeCollectionTransactionId: string;
};

/**
 * Creates a FeeCollection entity to track when protocol fees are collected.
 *
 * Airdrops v1.3, Flow v1.1, and Lockup v2.0 emit the `CollectFees` event when protocol fees are
 * collected.
 *
 * Starting from Airdrops v2.0, Flow v2.0, and Lockup v3.0, fee collection is handled via the
 * Comptroller. The Comptroller acts as a single interface for managing fees across all Sablier
 * protocols. Instead of emitting `CollectFees` from individual protocol contracts, the Comptroller
 * emits `TransferFees` when fees are transferred to the fee recipient. This includes fees from all
 * three protocols.
 */
export async function create(
  context: HandlerContext,
  event: Envio.Event,
  params: Params
): Promise<void> {
  const { admin, airdropCampaign, amount, protocol, skipLedger } = params;

  // Ignore zero-amount fee collections. This behavior is allowed in the contracts due to the
  // need to keep the contract size small.
  if (amount === 0n) {
    return;
  }

  const chain = sablier.chains.getOrThrow(event.chainId);
  const currency = chain.nativeCurrency.symbol;

  // Load entities
  const entities = await loadEntities(context, event, currency);

  // If transaction already exists, return early
  if (entities.feeCollectionTransaction) {
    return;
  }

  // Reconcile this sweep against the fees attributed to the swept contract.
  let unattributed: bigint | undefined;
  if (!skipLedger && !FeeLedger.FEE_EXCLUDED_CHAINS.includes(event.chainId)) {
    const key: FeeLedger.LedgerKey =
      protocol === COMPTROLLER
        ? { kind: "comptroller" }
        : { address: airdropCampaign ?? event.srcAddress, kind: "contract" };
    unattributed = await FeeLedger.collect(context, event.chainId, key, amount);
  }

  // Create transaction entity
  const transaction: Entity<"FeeCollection"> = {
    admin,
    airdropCampaign,
    amount,
    amountDisplay: formatEther(amount),
    block: BigInt(event.block.number),
    caller: event.transaction.from || "",
    chainId: BigInt(event.chainId),
    contractAddress: event.srcAddress,
    currency,
    daily_id: entities.feeCollectionId,
    hash: event.transaction.hash,
    id: entities.feeCollectionTransactionId,
    logIndex: BigInt(event.logIndex),
    protocol,
    timestamp: getTimestamp(event.block.timestamp),
    unattributed,
  };

  context.FeeCollectionDaily.set(addCollectionDaily(entities.feeCollection, transaction));
  context.FeeCollection.set(transaction);
}

async function loadEntities(
  context: HandlerContext,
  event: Envio.Event,
  currency: string
): Promise<LoadedEntities> {
  const feeCollectionId = Id.feeCollectionDaily(event.block.timestamp, currency);
  const feeCollectionTransactionId = Id.feeCollection(
    event.chainId,
    event.transaction.hash,
    event.logIndex
  );

  const [feeCollection, feeCollectionTransaction] = await Promise.all([
    context.FeeCollectionDaily.get(feeCollectionId),
    context.FeeCollection.get(feeCollectionTransactionId),
  ]);

  return {
    feeCollection,
    feeCollectionId,
    feeCollectionTransaction,
    feeCollectionTransactionId,
  };
}

export function addCollectionDaily(
  daily: Entity<"FeeCollectionDaily"> | undefined,
  tx: Entity<"FeeCollection">
): Entity<"FeeCollectionDaily"> {
  const amount = (daily?.amount ?? 0n) + tx.amount;
  const timestamp = tx.timestamp.getTime() / 1000;
  return {
    amount,
    amountDisplay: formatEther(amount),
    currency: tx.currency,
    date: daily?.date ?? getDate(timestamp),
    dateTimestamp: daily?.dateTimestamp ?? getDateTimestamp(timestamp),
    id: tx.daily_id,
  };
}
