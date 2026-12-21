/**
 * @see {@link: file://./../analytics.graphql}
 */
import type { Envio } from "../../common/bindings.js";
import { getMonthTimestamp, getTimestamp } from "../../common/time.js";
import type { Entity, HandlerContext } from "../bindings.js";
import { Id } from "../helpers/index.js";

export async function trackMonthlyActiveUser(
  context: HandlerContext,
  event: Envio.Event,
  userAddress: string
): Promise<void> {
  const activity = createActivity(userAddress, getTimestamp(event.block.timestamp));
  const existing = await context.UserActivityMonth.get(activity.id);
  if (existing) {
    // Presets and live chains can arrive out of chronological order.
    if (activity.firstActivityTimestamp < existing.firstActivityTimestamp) {
      context.UserActivityMonth.set(activity);
    }
    return;
  }

  const monthly = await context.UsersActiveMonthly.get(activity.month);
  context.UsersActiveMonthly.set(addActiveUser(monthly, activity));
  context.UserActivityMonth.set(activity);
}

export function createActivity(userAddress: string, timestamp: Date): Entity<"UserActivityMonth"> {
  const seconds = timestamp.getTime() / 1000;
  return {
    firstActivityTimestamp: timestamp,
    id: Id.userActivityMonth(userAddress, seconds),
    month: Id.usersActiveMonthly(seconds),
    userAddress: userAddress.toLowerCase(),
  };
}

export function addActiveUser(
  monthly: Entity<"UsersActiveMonthly"> | undefined,
  activity: Entity<"UserActivityMonth">
): Entity<"UsersActiveMonthly"> {
  return {
    count: (monthly?.count ?? 0n) + 1n,
    id: activity.month,
    month: activity.month,
    monthTimestamp:
      monthly?.monthTimestamp ??
      getMonthTimestamp(activity.firstActivityTimestamp.getTime() / 1000),
  };
}
