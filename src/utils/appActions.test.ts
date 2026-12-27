import { describe, expect, it } from "vitest";
import { parseAppAction } from "./appActions";

describe("parseAppAction", () => {
  it("reads the three shortcuts", () => {
    expect(parseAppAction("vaultedmoney://add-account")?.type).toBe(
      "add-account",
    );
    expect(parseAppAction("vaultedmoney://search")?.type).toBe("search");
    expect(parseAppAction("vaultedmoney://add-transaction")).toEqual({
      type: "add-transaction",
      draft: {},
    });
  });

  it("carries what Siri or a card tap already knows", () => {
    expect(
      parseAppAction(
        "vaultedmoney://add-transaction?amount=12.5&payee=Corner%20Kiosk&account=Visa",
      ),
    ).toEqual({
      type: "add-transaction",
      draft: { amount: 12.5, payee: "Corner Kiosk", account: "Visa" },
    });
  });

  it("ignores anything else", () => {
    expect(parseAppAction("https://vaulted.money/add-transaction")).toBeNull();
    expect(parseAppAction("vaultedmoney://erase")).toBeNull();
    expect(parseAppAction("vaultedmoney://add-transaction?amount=abc")).toEqual(
      { type: "add-transaction", draft: {} },
    );
  });
});
