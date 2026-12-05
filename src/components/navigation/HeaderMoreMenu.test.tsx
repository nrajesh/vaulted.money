import { afterEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { HeaderMoreMenu } from "./HeaderMoreMenu";
import { HelpDrawerProvider } from "@/contexts/HelpDrawerContext";

const win = window as unknown as { electron?: unknown };

const openHelp = vi.hoisted(() => vi.fn());
vi.mock("@/contexts/HelpDrawerContext", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/contexts/HelpDrawerContext")>()),
  useHelpDrawer: () => ({ openHelp }),
}));

type MenuProps = Partial<React.ComponentProps<typeof HeaderMoreMenu>>;

const renderMenu = (props: MenuProps = {}) =>
  render(
    <MemoryRouter>
      <HelpDrawerProvider>
        <HeaderMoreMenu
          variant="desktop"
          displayName="Home Budget"
          switchLedger={vi.fn()}
          {...props}
        />
      </HelpDrawerProvider>
    </MemoryRouter>,
  );

const openMenu = () =>
  userEvent.click(screen.getByRole("button", { name: "More actions" }));

const itemNames = () =>
  screen.getAllByRole("menuitem").map((item) => item.textContent);

afterEach(() => {
  delete win.electron;
  openHelp.mockClear();
});

describe("HeaderMoreMenu on desktop", () => {
  it("lists Settings, Language, Help, feedback and Switch ledger", async () => {
    renderMenu();
    await openMenu();
    expect(itemNames()).toEqual([
      "Settings",
      "Language",
      "Help",
      "Give feedback",
      "Switch ledger",
    ]);
    expect(screen.getByRole("menuitem", { name: "Settings" })).toHaveAttribute(
      "href",
      "/settings",
    );
    expect(screen.getByRole("menuitem", { name: "Language" })).toHaveAttribute(
      "href",
      "/language",
    );
  });

  it("opens Help and closes the menu", async () => {
    renderMenu();
    await openMenu();
    await userEvent.click(screen.getByRole("menuitem", { name: "Help" }));
    expect(openHelp).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("menuitem")).toBeNull();
  });

  it("opens the feedback dialog from its menu item", async () => {
    renderMenu();
    await openMenu();
    await userEvent.click(
      screen.getByRole("menuitem", { name: "Give feedback" }),
    );
    expect(
      await screen.findByRole("dialog", { name: "Share feedback" }),
    ).toBeInTheDocument();
  });

  it("switches ledger", async () => {
    const switchLedger = vi.fn();
    renderMenu({ switchLedger });
    await openMenu();
    await userEvent.click(
      screen.getByRole("menuitem", { name: "Switch ledger" }),
    );
    expect(switchLedger).toHaveBeenCalledTimes(1);
  });

  it("has no theme choice (the header has its own switch) and no Connect an agent", async () => {
    win.electron = { getApiConfig: () => Promise.resolve({}) };
    renderMenu();
    await openMenu();
    expect(screen.queryByRole("menuitemradio")).toBeNull();
    expect(
      screen.queryByRole("menuitem", { name: /Connect an AI/ }),
    ).toBeNull();
  });
});

describe("HeaderMoreMenu on a phone", () => {
  it("replaces the old … menu: Home, Settings, Language, feedback, Switch ledger", async () => {
    renderMenu({ variant: "phone", setTheme: vi.fn() });
    await openMenu();
    expect(screen.getByText("Home Budget")).toBeInTheDocument();
    expect(itemNames()).toEqual([
      "Home",
      "Settings",
      "Language",
      "Give feedback",
      "Switch ledger",
    ]);
    expect(screen.getByRole("menuitem", { name: "Home" })).toHaveAttribute(
      "href",
      "/",
    );
  });

  it("leaves Home out in the apps, where it would duplicate Switch ledger", async () => {
    win.electron = { selectFolder: () => Promise.resolve(null) };
    renderMenu({ variant: "phone", setTheme: vi.fn() });
    await openMenu();
    expect(itemNames()).toEqual([
      "Settings",
      "Language",
      "Give feedback",
      "Switch ledger",
    ]);
  });

  it("keeps Help in the phone header, not in the menu", async () => {
    renderMenu({ variant: "phone", setTheme: vi.fn() });
    await openMenu();
    expect(screen.queryByRole("menuitem", { name: "Help" })).toBeNull();
  });

  it("shows Light, Auto and Dark with the saved choice selected", async () => {
    const setTheme = vi.fn();
    renderMenu({ variant: "phone", theme: "system", setTheme });
    await openMenu();
    expect(screen.getByRole("menuitemradio", { name: "Auto" })).toBeChecked();
    expect(
      screen.getByRole("menuitemradio", { name: "Light" }),
    ).not.toBeChecked();
    await userEvent.click(screen.getByRole("menuitemradio", { name: "Light" }));
    expect(setTheme).toHaveBeenCalledWith("light");
    await userEvent.click(screen.getByRole("menuitemradio", { name: "Auto" }));
    expect(setTheme).toHaveBeenCalledWith("system");
  });

  it("reaches and picks a theme with the keyboard", async () => {
    const setTheme = vi.fn();
    renderMenu({ variant: "phone", theme: "system", setTheme });
    screen.getByRole("button", { name: "More actions" }).focus();
    await userEvent.keyboard("{Enter}");
    const dark = screen.getByRole("menuitemradio", { name: "Dark" });
    // Arrow keys walk the menu's items until the Dark choice has focus.
    for (let step = 0; step < 15 && document.activeElement !== dark; step++) {
      await userEvent.keyboard("{ArrowDown}");
    }
    expect(document.activeElement).toBe(dark);
    await userEvent.keyboard("{Enter}");
    expect(setTheme).toHaveBeenCalledWith("dark");
  });

  it("does not navigate inside the homepage preview", async () => {
    renderMenu({
      variant: "phone",
      setTheme: vi.fn(),
      isHomepageMobilePreview: true,
    });
    await openMenu();
    expect(
      screen.queryByRole("menuitem", { name: "Switch ledger" }),
    ).toBeNull();
  });
});
