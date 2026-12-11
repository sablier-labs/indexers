import { Contract } from "../../../bindings.js";
import { FeePolicies } from "../../../store/fee-resolver.js";
import { Store } from "../../../store/index.js";
import {
  handleApproval,
  handleApprovalForAll,
  handleTransfer,
} from "../../common/event-handlers.js";

// See https://github.com/enviodev/hyperindex/issues/765
import "../../../presets/presets";

/* -------------------------------------------------------------------------- */
/*                              CREATE HANDLERS                              */
/* -------------------------------------------------------------------------- */

import "./SablierLockup/create-dynamic";
import "./SablierLockup/create-linear";
import "./SablierLockup/create-tranched";

/* -------------------------------------------------------------------------- */
/*                               LOCKUP-SPECIFIC                              */
/* -------------------------------------------------------------------------- */

Contract.Lockup.Lockup_v2_0.CancelLockupStream.handler(async ({ context, event }) => {
  await Store.User.createOrUpdate(context, event, [
    event.params.sender,
    event.params.recipient,
    event.transaction.from,
  ]);
});

Contract.Lockup.Lockup_v2_0.CollectFees.handler(async ({ context, event }) => {
  await Store.FeeCollection.create(context, event, {
    admin: event.params.admin,
    airdropCampaign: undefined,
    amount: event.params.feeAmount,
    protocol: "lockup",
  });
});

// The withdrawals failed, but the contract kept the fee. No minimum applies to a failed withdrawal.
Contract.Lockup.Lockup_v2_0.InvalidWithdrawalInWithdrawMultiple.handler(
  async ({ context, event }) => {
    await Store.Fees.createOrUpdate(context, event, FeePolicies.voluntaryContract);
  }
);

Contract.Lockup.Lockup_v2_0.RenounceLockupStream.handler(async ({ context, event }) => {
  await Store.User.createOrUpdate(context, event, [event.transaction.from]);
});

Contract.Lockup.Lockup_v2_0.WithdrawFromLockupStream.handler(async ({ context, event }) => {
  await Store.User.createOrUpdate(context, event, [event.params.to, event.transaction.from]);
  // Lockup v2.0 introduced fees, so we track fees
  await Store.Fees.createOrUpdate(context, event, FeePolicies.voluntaryContract);
});

/* -------------------------------------------------------------------------- */
/*                                   ERC-721                                  */
/* -------------------------------------------------------------------------- */

Contract.Lockup.Lockup_v2_0.Approval.handler(async ({ context, event }) => {
  await handleApproval(context, event, {
    approved: event.params.approved,
    owner: event.params.owner,
  });
});

Contract.Lockup.Lockup_v2_0.ApprovalForAll.handler(async ({ context, event }) => {
  await handleApprovalForAll(context, event, {
    operator: event.params.operator,
    owner: event.params.owner,
  });
});

Contract.Lockup.Lockup_v2_0.Transfer.handler(async ({ context, event }) => {
  await handleTransfer(context, event, {
    from: event.params.from,
    to: event.params.to,
  });
});
