import { describe, expect, it } from "vitest";
import { createRationDesk, ITEMS } from "@/lib/ration-desk";
import { slipDetailFor, slipDetailsOn, packageSizeFor } from "@/lib/slip";

const FATIMA = "42101-1234567-1";

const largeItems = { flour: 20, rice: 10, sugar: 4, oil: 4, daal: 4 };
const smallItems = { flour: 10, rice: 5, sugar: 2, oil: 2, daal: 2 };

function deskWithFatima() {
  const desk = createRationDesk();
  expect(
    desk.registerFamily({
      name: "Fatima Bibi",
      cnic: FATIMA,
      phone: "03001234567",
      area: "Orangi",
      members: 10,
      income: 40000,
    }).ok,
  ).toBe(true);
  for (const item of ITEMS) expect(desk.correctStock(item, 100).ok).toBe(true);
  return desk;
}

describe("R37 slip details", () => {
  it("R37-a: a slip detail has every field and masks the CNIC", () => {
    const desk = deskWithFatima();
    const given = desk.distribute(FATIMA, "2026-12-14");
    expect(given.ok).toBe(true);
    if (!given.ok) return;

    const detail = slipDetailFor(desk, given.slip);

    expect(detail).toEqual({
      slip: "2026-12-001",
      date: "2026-12-14",
      name: "Fatima Bibi",
      cnic: "42101-*******-1",
      area: "Orangi",
      packageSize: "Large",
      items: largeItems,
    });
    expect(JSON.stringify(detail)).not.toContain(FATIMA);
    expect(packageSizeFor(smallItems)).toBe("Small");
    expect(packageSizeFor(largeItems)).toBe("Large");
  });

  it("R37-b: today's slip list has masked details and no full CNIC", () => {
    const desk = deskWithFatima();
    expect(desk.distribute(FATIMA, "2026-12-14").ok).toBe(true);

    const details = slipDetailsOn(desk, "2026-12-14");

    expect(details).toHaveLength(1);
    expect(details[0]).toMatchObject({
      slip: "2026-12-001",
      name: "Fatima Bibi",
      cnic: "42101-*******-1",
      area: "Orangi",
      date: "2026-12-14",
      packageSize: "Large",
    });
    expect(JSON.stringify(details)).not.toContain(FATIMA);
    expect(slipDetailsOn(desk, "2026-12-13")).toEqual([]);
    expect(slipDetailFor(desk, "2026-12-999")).toBeUndefined();
  });
});
