import { describe, expect, it } from "vitest";
import { formatPrice } from "@/lib/listings/format";

const labels = { perHour: "₩/ч", perMonth: "₩/мес", deposit: "залог", free: "Даром" };

describe("formatPrice", () => {
  it("formats hourly and monthly pay with thousands separators", () => {
    expect(formatPrice({ amount: 11000, unit: "hour" }, "ru", labels)).toBe("11 000 ₩/ч");
    expect(formatPrice({ amount: 2300000, unit: "month" }, "en", labels)).toBe("2,300,000 ₩/мес");
  });

  it("adds the deposit for monthly rent and shows jeonse as a deposit only", () => {
    expect(formatPrice({ amount: 500000, unit: "month", deposit: 5000000 }, "ru", labels)).toBe("500 000 ₩/мес · залог 5 000 000 ₩");
    expect(formatPrice({ amount: null, unit: "deposit", deposit: 120000000 }, "ko", labels)).toBe("залог 120,000,000 ₩");
  });

  it("shows free items and one-off prices", () => {
    expect(formatPrice({ amount: 0, unit: "once" }, "ru", labels)).toBe("Даром");
    expect(formatPrice({ amount: 25000, unit: "once" }, "ru", labels)).toBe("25 000 ₩");
  });
});
