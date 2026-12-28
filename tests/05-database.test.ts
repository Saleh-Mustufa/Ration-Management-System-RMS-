import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createRationDesk } from "@/lib/ration-desk";

type FamilyRow = {
  id: number;
  cnic: string;
  name: string;
  phone: string;
  area: string;
  members: number;
  income: number;
  status: string;
};

type StockRow = { item: string; quantity: number };

type DistributionRow = {
  id: number;
  slip: string;
  cnic: string;
  given_on: string;
  flour: number;
  rice: number;
  sugar: number;
  oil: number;
  daal: number;
};

type DbMap = {
  rowsToDeskData: RowsToDesk;
  deskDataToRows: (data: unknown) => {
    families: FamilyRow[];
    stock: StockRow[];
    distributions: DistributionRow[];
  };
  lastSlipByMonth: (rows: DistributionRow[]) => { month: string; last_number: number }[];
  maskFamilyRows: (rows: FamilyRow[]) => FamilyRow[];
  familyList: (data: unknown) => { id: number; cnic: string; name: string }[];
  findFamilyById: (data: unknown, id: number | string) => { id: number; cnic: string; name: string } | undefined;
};

type RowsToDesk = (rows: {
  families: FamilyRow[];
  stock: StockRow[];
  distributions: DistributionRow[];
}) => unknown;

async function dbMap(): Promise<DbMap> {
  try {
    return (await import("../lib/db-map")) as unknown as DbMap;
  } catch {
    throw new Error("lib/db-map is not built yet");
  }
}

const fatima: FamilyRow = {
  id: 1,
  cnic: "42101-1234567-1",
  name: "Fatima Bibi",
  phone: "03001234567",
  area: "Orangi",
  members: 10,
  income: 40000,
  status: "eligible",
};

const large = { flour: 20, rice: 10, sugar: 4, oil: 4, daal: 4 };

const december: DistributionRow = {
  id: 1,
  slip: "2026-12-001",
  cnic: "42101-1234567-1",
  given_on: "2026-12-20",
  ...large,
};

function schemaSql(): string {
  return readFileSync(join(process.cwd(), "db", "schema.sql"), "utf8").toLowerCase();
}

describe("R40 shared database mapping", () => {
  it("R40-a maps separate rows into one desk", async () => {
    const { rowsToDeskData } = await dbMap();
    const desk = createRationDesk(
      rowsToDeskData({
        families: [fatima],
        stock: [
          { item: "flour", quantity: 40 },
          { item: "rice", quantity: 30 },
          { item: "sugar", quantity: 4 },
          { item: "oil", quantity: 4 },
          { item: "daal", quantity: 4 },
        ],
        distributions: [december],
      }),
    );

    expect(desk.getFamily("42101-1234567-1")?.name).toBe("Fatima Bibi");
    expect(desk.getStock().flour).toBe(40);
    expect(desk.getMonthlyReport("2026-12").familiesServed).toBe(1);
  });
});

describe("R44 saved slip counter", () => {
  it("R44-a saves the last slip number for a month", async () => {
    const { deskDataToRows, lastSlipByMonth } = await dbMap();
    const rows = deskDataToRows({
      version: 1,
      families: [],
      stock: { flour: 0, rice: 0, sugar: 0, oil: 0, daal: 0 },
      distributions: [
        { cnic: "42101-1234567-1", date: "2026-12-01", slip: "2026-12-001", items: large },
        { cnic: "42101-7654321-9", date: "2026-12-20", slip: "2026-12-002", items: large },
        { cnic: "42101-1234567-1", date: "2027-01-05", slip: "2027-01-001", items: large },
      ],
    });

    expect(lastSlipByMonth(rows.distributions)).toEqual([
      { month: "2026-12", last_number: 2 },
      { month: "2027-01", last_number: 1 },
    ]);
  });
});

describe("R42 masked CNIC in database rows", () => {
  it("R42-a screen family rows use the masked CNIC", async () => {
    const { maskFamilyRows } = await dbMap();
    const rows = maskFamilyRows([fatima]);

    expect(rows[0].cnic).toBe("42101-*******-1");
    expect(rows[0].id).toBe(1);
    expect(JSON.stringify(rows)).not.toContain("42101-1234567-1");
  });

  it("R42-b two families with the same masked CNIC keep separate ids", async () => {
    const { familyList, findFamilyById, rowsToDeskData } = await dbMap();
    const aisha: FamilyRow = {
      ...fatima,
      id: 1,
      cnic: "42101-1111111-1",
      name: "Aisha Noor",
    };
    const sana: FamilyRow = {
      ...fatima,
      id: 2,
      cnic: "42101-2222222-1",
      name: "Sana Khan",
    };
    const desk = createRationDesk(
      rowsToDeskData({ families: [aisha, sana], stock: [], distributions: [] }),
    );
    const data = desk.getData();
    const list = familyList(data);

    expect(list.map((family) => family.id)).toEqual([1, 2]);
    expect(list.map((family) => family.cnic)).toEqual(["42101-*******-1", "42101-*******-1"]);
    expect(list.map((family) => family.name)).toEqual(["Aisha Noor", "Sana Khan"]);
    expect(JSON.stringify(list)).not.toContain("42101-1111111-1");
    expect(JSON.stringify(list)).not.toContain("42101-2222222-1");
    expect(findFamilyById(data, 2)?.name).toBe("Sana Khan");
    expect(findFamilyById(data, 1)?.name).toBe("Aisha Noor");
  });
});

describe("R46 setup SQL", () => {
  it("R46-a setup SQL makes the four separate tables", () => {
    const sql = schemaSql();

    for (const table of ["families", "stock", "distributions", "slip_counters"]) {
      expect(sql).toMatch(new RegExp(`create table if not exists\\s+${table}\\b`));
    }
    expect(sql).toMatch(/insert into stock/);
    expect(sql).toMatch(/on conflict/);
    expect(sql).not.toMatch(/jsonb?/);
  });
});

describe("R45 unique CNIC", () => {
  it("R45-a setup SQL keeps the CNIC unique", () => {
    const sql = schemaSql();

    expect(sql).toMatch(/cnic\s+text\s+not null\s+unique/);
    expect(sql).toMatch(/slip\s+text\s+not null\s+unique/);
  });
});
