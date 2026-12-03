import { describe, expect, it } from "vitest";
import { calculateBalances, simplifyDebts } from "@/lib/money/balance";

describe("calculateBalances", () => {
  it("CLAUDE.md: one participant who paid everything and owes everything nets to zero", () => {
    const balances = calculateBalances(
      ["a"],
      [{ payerId: "a", amountBaseMinor: 10000 }],
      [{ userId: "a", shareMinor: 10000 }],
      [],
    );
    expect(balances).toEqual({ a: 0 });
  });

  it("BR-02: 1000,00 ₸ split with a remainder still sums balances to zero", () => {
    // floor(100000/3)=33333, остаток 1 → первому (a) достаётся 33334.
    const balances = calculateBalances(
      ["a", "b", "c"],
      [{ payerId: "a", amountBaseMinor: 100000 }],
      [
        { userId: "a", shareMinor: 33334 },
        { userId: "b", shareMinor: 33333 },
        { userId: "c", shareMinor: 33333 },
      ],
      [],
    );
    expect(balances).toEqual({ a: 66666, b: -33333, c: -33333 });
    expect(Object.values(balances).reduce((sum, v) => sum + v, 0)).toBe(0);
  });

  it("BR-05: отправленные переводы увеличивают баланс, полученные — уменьшают", () => {
    const balances = calculateBalances(
      ["a", "b"],
      [{ payerId: "a", amountBaseMinor: 10000 }],
      [
        { userId: "a", shareMinor: 5000 },
        { userId: "b", shareMinor: 5000 },
      ],
      [{ fromUserId: "b", toUserId: "a", amountMinor: 5000 }],
    );
    expect(balances).toEqual({ a: 0, b: 0 });
  });

  it("CLAUDE.md: very large amounts stay precise", () => {
    const balances = calculateBalances(
      ["a", "b"],
      [{ payerId: "a", amountBaseMinor: 99_999_999_900 }],
      [
        { userId: "a", shareMinor: 49_999_999_950 },
        { userId: "b", shareMinor: 49_999_999_950 },
      ],
      [],
    );
    expect(balances).toEqual({ a: 49_999_999_950, b: -49_999_999_950 });
  });

  it("CLAUDE.md: empty input returns no balances", () => {
    expect(calculateBalances([], [], [], [])).toEqual({});
  });

  it("members with no expenses or transfers stay at zero", () => {
    expect(calculateBalances(["a", "b"], [], [], [])).toEqual({ a: 0, b: 0 });
  });
});

describe("simplifyDebts", () => {
  it("CLAUDE.md: all-zero balances need no transfers", () => {
    expect(simplifyDebts({ a: 0, b: 0 })).toEqual([]);
  });

  it("BAL-02: a single creditor/debtor pair settles in one transfer", () => {
    expect(simplifyDebts({ a: 1000, b: -1000 })).toEqual([{ fromUserId: "b", toUserId: "a", amountMinor: 1000 }]);
  });

  it("BR-06: tie-break is deterministic by participant id, not join order", () => {
    // Два кредитора с одинаковым балансом — выбирается тот, чей id меньше ("x" < "z").
    const result = simplifyDebts({ z: 500, x: 500, debtor: -1000 });
    expect(result).toEqual([
      { fromUserId: "debtor", toUserId: "x", amountMinor: 500 },
      { fromUserId: "debtor", toUserId: "z", amountMinor: 500 },
    ]);
  });

  it("BR-06: produces at most n - 1 transfers for n participants", () => {
    const balances = { a: 100, b: 200, c: -150, d: -150 };
    const result = simplifyDebts(balances);
    expect(result.length).toBeLessThanOrEqual(Object.keys(balances).length - 1);

    // Если провести рекомендованные переводы, баланс каждого участника
    // обнулится — переводы в точности покрывают исходные балансы.
    const transferEffect = calculateBalances(Object.keys(balances), [], [], result);
    for (const id of Object.keys(balances)) {
      expect(balances[id as keyof typeof balances] + transferEffect[id]).toBe(0);
    }
  });

  it("tz.md §14: воспроизводит рекомендованные переводы демо-кейса (Турция)", () => {
    // Баланс посчитан вручную в src/mocks/demo-trip.ts (DEMO_BALANCES) из
    // реальных расходов демо-поездки; результат должен совпасть с
    // DEMO_RECOMMENDED_TRANSFERS — 3 перевода при 4 участниках (≤ n − 1).
    const balances = {
      aidos: 3_816_666,
      dana: 21_316_667,
      erlan: -12_233_333,
      madina: -12_900_000,
    };

    expect(simplifyDebts(balances)).toEqual([
      { fromUserId: "madina", toUserId: "dana", amountMinor: 12_900_000 },
      { fromUserId: "erlan", toUserId: "dana", amountMinor: 8_416_667 },
      { fromUserId: "erlan", toUserId: "aidos", amountMinor: 3_816_666 },
    ]);
  });

  it("CLAUDE.md: empty input returns no transfers", () => {
    expect(simplifyDebts({})).toEqual([]);
  });
});
