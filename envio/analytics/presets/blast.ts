import { loadBlastSnapshot } from "../../common/blast.js";
import type { Entity, HandlerContext } from "../bindings.js";
import { Store } from "../store/index.js";

const expectedRows = {
  AirdropCampaign: 3,
  CallTrace: 56,
  CustomFee: 0,
  FeeCollection: 5,
  FeeLedger: 2,
  FeeTransaction: 65,
  User: 2165,
  UserTransaction: 11_147,
};

type Table = keyof typeof expectedRows;
type Snapshot = { [K in Table]: Entity<K>[] };
const tables = Object.keys(expectedRows) as Table[];

/** Restore chain-scoped rows verbatim. Only shared aggregates need to be rebuilt. */
export async function initializeBlastData(context: HandlerContext): Promise<void> {
  const snapshot = loadBlastSnapshot<Snapshot>(new URL("./blast.json.gz", import.meta.url));
  for (const table of tables) {
    const rows = snapshot[table];
    const ids = new Set(rows.map((row) => row.id));
    if (
      rows.length !== expectedRows[table] ||
      ids.size !== rows.length ||
      rows.some((row) => !row.id.startsWith("81457_"))
    ) {
      throw new Error(`Invalid Blast snapshot for ${table}`);
    }
  }

  // Finish all reads and calculations before writing anything to the handler context.
  const [fees, users] = await Promise.all([
    mergeFees(context, snapshot),
    mergeActivity(context, snapshot),
  ]);

  const stores: { [K in Table]: { set: (row: Entity<K>) => void } } = context;
  function restore<K extends Table>(table: K) {
    for (const row of snapshot[table]) {
      stores[table].set(row);
    }
  }
  for (const table of tables) {
    restore(table);
  }
  for (const row of fees.fiat.values()) {
    context.FiatFeesDaily.set(row);
  }
  for (const row of fees.crypto.values()) {
    context.CryptoFeesDaily.set(row);
  }
  for (const row of fees.collected.values()) {
    context.FeeCollectionDaily.set(row);
  }
  for (const row of users.activities) {
    context.UserActivityMonth.set(row);
  }
  for (const row of users.monthly.values()) {
    context.UsersActiveMonthly.set(row);
  }
}

async function loadById<T extends { id: string }>(
  table: { getWhere: (filter: { id: { _in: string[] } }) => Promise<T[]> },
  ids: Iterable<string>
): Promise<Map<string, T>> {
  const rows = await table.getWhere({ id: { _in: [...new Set(ids)] } });
  return new Map(rows.map((row) => [row.id, row]));
}

async function mergeFees(
  context: HandlerContext,
  { FeeTransaction: fees, FeeCollection: collections }: Snapshot
) {
  const [recordedFees, recordedCollections, fiat, crypto, collected] = await Promise.all([
    loadById(
      context.FeeTransaction,
      fees.map((tx) => tx.id)
    ),
    loadById(
      context.FeeCollection,
      collections.map((tx) => tx.id)
    ),
    loadById(
      context.FiatFeesDaily,
      fees.map((tx) => tx.dailyFiatFees_id)
    ),
    loadById(
      context.CryptoFeesDaily,
      fees.map((tx) => tx.dailyCryptoFees_id)
    ),
    loadById(
      context.FeeCollectionDaily,
      collections.map((tx) => tx.daily_id)
    ),
  ]);

  // Use the frozen prices and daily IDs. Every transaction on the same day sees the previous sum.
  for (const tx of fees) {
    if (!recordedFees.has(tx.id)) {
      const { dailyFiatFees_id: date, dailyCryptoFees_id: currencyDay } = tx;
      fiat.set(date, Store.Fees.addFiatFeesDaily(fiat.get(date), tx));
      crypto.set(currencyDay, Store.Fees.addCryptoFeesDaily(crypto.get(currencyDay), tx));
    }
  }
  for (const tx of collections) {
    if (!recordedCollections.has(tx.id)) {
      collected.set(
        tx.daily_id,
        Store.FeeCollection.addCollectionDaily(collected.get(tx.daily_id), tx)
      );
    }
  }
  return { collected, crypto, fiat };
}

async function mergeActivity(context: HandlerContext, snapshot: Snapshot) {
  const addresses = new Map(snapshot.User.map((user) => [user.id, user.address]));
  const earliest = new Map<string, Entity<"UserActivityMonth">>();
  for (const tx of snapshot.UserTransaction) {
    const address = addresses.get(tx.user_id);
    if (!address) {
      throw new Error(`Missing Blast user ${tx.user_id}`);
    }
    const activity = Store.UsersActiveMonthly.createActivity(address, tx.timestamp);
    const previous = earliest.get(activity.id);
    if (!previous || tx.timestamp < previous.firstActivityTimestamp) {
      earliest.set(activity.id, activity);
    }
  }

  const [existing, monthly] = await Promise.all([
    loadById(context.UserActivityMonth, earliest.keys()),
    loadById(
      context.UsersActiveMonthly,
      [...earliest.values()].map((row) => row.month)
    ),
  ]);
  const activities: Entity<"UserActivityMonth">[] = [];
  for (const activity of earliest.values()) {
    const previous = existing.get(activity.id);
    if (!previous) {
      const { month } = activity;
      monthly.set(month, Store.UsersActiveMonthly.addActiveUser(monthly.get(month), activity));
    }
    if (!previous || activity.firstActivityTimestamp < previous.firstActivityTimestamp) {
      activities.push(activity);
    }
  }
  return { activities, monthly };
}
