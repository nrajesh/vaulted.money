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
let latestDate: string;
const Form = ({
  date: from,
  start,
}: {
  date: string;
  start?: RepeatChoice;
}) => {
  const [every, setEvery] = useState(start ?? readRepeat());
  const [date, setDate] = useState(from);
  useEffect(() => {
    latest = every;
    latestDate = date;
  }, [every, date]);
  return (
    <ScheduleRepeat
      every={every}
      date={date}
      onChange={setEvery}
      onDateChange={setDate}
    />
  );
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
    await pick("On the", "Last");
    await pick("Which day", "Weekday");
    expect(repeatRuleOf(latest, "2027-01-12").repeat_on).toBe("last-weekday");
    expect(screen.getByText(/^Next:/)).toHaveTextContent(
      "Next: Fri, Jan 29, 2027 · Fri, Feb 26, 2027 · Wed, Mar 31, 2027",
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
      "Sun, Jan 31, 2027 · Sun, Feb 28, 2027 · Wed, Mar 31, 2027",
    );
  });

  it("moves a day off the weekend and back again", async () => {
    render(<Form date="2027-01-15" />);
    await pick("If it's a weekend", "Friday before");
    expect(repeatRuleOf(latest, "2027-01-15").weekend_rule).toBe("before");
    await pick("If it's a weekend", "Keep the day");
    expect(repeatRuleOf(latest, "2027-01-15").weekend_rule).toBeNull();
  });

  it("repeats every three months on any day of the month", async () => {
    render(<Form date="2031-01-10" start={{ ...readRepeat(), value: "3" }} />);
    await pick("Which day", "17");
    expect(latestDate).toBe("2031-01-17");
    expect(repeatRuleOf(latest, latestDate)).toEqual({
      frequency: "3m",
      repeat_on: null,
      weekend_rule: null,
    });
    expect(screen.getByText(/^Next:/)).toHaveTextContent(
      "Fri, Jan 17, 2031 · Thu, Apr 17, 2031 · Thu, Jul 17, 2031",
    );
  });

  it("keeps aiming for the 31st picked in a short month", async () => {
    render(<Form date="2031-02-10" />);
    await pick("Which day", "31");
    expect(latestDate).toBe("2031-02-28");
    expect(repeatRuleOf(latest, latestDate).repeat_on).toBe("31");
    expect(
      screen.getByRole("combobox", { name: "Which day" }),
    ).toHaveTextContent("31");
  });

  it("offers a plain day only for the last one", async () => {
    render(<Form date="2031-01-10" />);
    await pick("On the", "First");
    expect(latest.on).toBe("first-monday");
    await userEvent.click(screen.getByRole("combobox", { name: "Which day" }));
    expect(screen.queryByRole("option", { name: "Day" })).toBeNull();
    await userEvent.click(screen.getByRole("option", { name: "Friday" }));
    await pick("On the", "Last");
    expect(latest.on).toBe("last-friday");
    await pick("Which day", "Day");
    expect(latest.on).toBe("last-day");
  });

  it("asks for the weekday of weeks, and moves the date to it", async () => {
    render(<Form date="2031-01-10" />);
    await pick("Unit", "Weeks");
    expect(screen.queryByRole("combobox", { name: "On the" })).toBeNull();
    expect(screen.getByRole("combobox", { name: "On" })).toHaveTextContent(
      "Friday",
    );
    await pick("On", "Thursday");
    expect(latestDate).toBe("2031-01-16");
    // Counted from the 10th again, not from the Thursday just tried.
    await pick("On", "Sunday");
    expect(latestDate).toBe("2031-01-12");
  });
});
