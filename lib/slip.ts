import { ITEMS, maskCnic, packageFor } from "./ration-desk";
import type { Item, RationDesk } from "./ration-desk";

export type PackageSize = "Small" | "Large";

/** One ration slip as the screen sees it. The CNIC is always masked here. */
export type SlipDetail = {
  slip: string;
  date: string;
  name: string;
  cnic: string;
  area: string;
  packageSize: PackageSize;
  items: Record<Item, number>;
};

type SavedDistribution = {
  cnic: string;
  date: string;
  slip: string;
  items: Record<Item, number>;
};

type SavedData = { distributions?: SavedDistribution[] };

function emptyItems(): Record<Item, number> {
  const items = { flour: 0, rice: 0, sugar: 0, oil: 0, daal: 0 } as Record<Item, number>;
  for (const item of ITEMS) items[item] = 0;
  return items;
}

function copyItems(items: Partial<Record<Item, number>> | undefined): Record<Item, number> {
  const copy = emptyItems();
  for (const item of ITEMS) {
    const value = items?.[item];
    if (typeof value === "number" && Number.isInteger(value) && value >= 0) copy[item] = value;
  }
  return copy;
}

/** The package size comes from the amounts given, so a later edit cannot change a past slip. */
export function packageSizeFor(items: Record<Item, number>): PackageSize {
  return items.flour >= packageFor(5).flour ? "Large" : "Small";
}

/** Builds one masked slip detail from a ration record and the desk's saved family. */
export function slipDetail(desk: RationDesk, entry: SavedDistribution): SlipDetail {
  const family = desk.getFamily(entry.cnic);
  const items = copyItems(entry.items);

  return {
    slip: entry.slip,
    date: entry.date,
    name: family?.name ?? "Unknown family",
    cnic: maskCnic(entry.cnic),
    area: family?.area ?? "Unknown area",
    packageSize: packageSizeFor(items),
    items,
  };
}

function savedDistributions(desk: RationDesk): SavedDistribution[] {
  const saved = desk.getData() as SavedData | undefined;
  return Array.isArray(saved?.distributions) ? saved.distributions : [];
}

/** Finds one slip detail by slip number. */
export function slipDetailFor(desk: RationDesk, slip: string): SlipDetail | undefined {
  const entry = savedDistributions(desk).find((ration) => ration.slip === slip);
  return entry ? slipDetail(desk, entry) : undefined;
}

/** All slip details for one date, in the order they were saved. */
export function slipDetailsOn(desk: RationDesk, date: string): SlipDetail[] {
  return savedDistributions(desk)
    .filter((ration) => ration.date === date)
    .map((ration) => slipDetail(desk, ration));
}
