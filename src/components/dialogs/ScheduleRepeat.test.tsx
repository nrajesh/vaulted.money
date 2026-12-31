import { useEffect, useState } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeAll, describe, expect, it, vi } from "vitest";
import {
  readRepeat,
  repeatRuleOf,
  type RepeatChoice,
} from "@/utils/repeatChoice";
import { ScheduleRepeat } from "./ScheduleRepeat";

let latest: RepeatChoice;
const Form = ({ date, start }: { date: string; start?: RepeatChoice }) => {
  const [every, setEvery] = useState(start ?? readRepeat());
  useEffect(() => {
    latest = every;
  }, [every]);
  return <ScheduleRepeat every={every} date={date} onChange={setEvery} />;
};

const pick = async (list: string, option: string) => {
  await userEvent.click(screen.getByRole("combobox", { name: list }));
  await userEvent.click(screen.getByRole("option", { name: option }));
};

describe("ScheduleRepeat", () => {
  // jsdom has none, and an opened list calls it.
  beforeAll(() => {
    Element.prototype.scrollIntoView = vi.fn();
  });

  it("sets the last weekday and shows the dates that gives", async () => {
    render(<Form date="2027-01-12" />);
    expect(screen.queryByText(/^Next:/)).toBeNull();
    await pick("On the", "Last");
    await pick("Which day", "Weekday (Mon to Fri)");
    expect(repeatRuleOf(latest, "2027-01-12").repeat_on).toBe("last-weekday");
    expect(screen.getByText(/^Next:/)).toHaveTextContent(
      "Next: Jan 29, 2027 · Feb 26, 2027 · Mar 31, 2027",
    );
    // A named day already avoids or wants the weekend.
    expect(
      screen.queryByRole("combobox", { name: "If it's a weekend" }),
    ).toBeNull();
  });

  it("explains what the 31st does in shorter months", () => {
    render(<Form date="2027-01-31" />);
    expect(
      screen.getByText("Shorter months use their last day."),
    ).toBeInTheDocument();
    expect(screen.getByText(/^Next:/)).toHaveTextContent(
      "Jan 31, 2027 · Feb 28, 2027 · Mar 31, 2027",
    );
  });

  it("moves a day off the weekend and back again", async () => {
    render(<Form date="2027-01-15" />);
    await pick("If it's a weekend", "Friday before");
    expect(repeatRuleOf(latest, "2027-01-15").weekend_rule).toBe("before");
    await pick("If it's a weekend", "Keep the day");
    expect(repeatRuleOf(latest, "2027-01-15").weekend_rule).toBeNull();
  });

  it("asks no day of the month for weeks", async () => {
    render(<Form date="2027-01-31" />);
    await pick("Unit", "Weeks");
    expect(screen.queryByRole("combobox", { name: "On the" })).toBeNull();
    expect(screen.queryByText(/^Next:/)).toBeNull();
  });
});
