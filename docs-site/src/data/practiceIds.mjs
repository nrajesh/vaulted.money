/**
 * The names and fixed IDs in the practice books. Kept apart from the books, so
 * the form can fill them in without loading the app's code.
 */

/** IDs that look like the app's but are the same every time, so the guide and the form can use them. */
export const practiceId = (letter, n) => {
  const start = ((n * 0x9e3779b1) >>> 4).toString(16).padStart(7, "0").slice(-7);
  return `${letter}${start}-0000-4000-8000-${letter}${String(n).padStart(11, "0")}`;
};

const KINDS = {
  accounts: { letter: "c", names: ["Everyday Card", "Joint Checking", "Rainy Day"] },
  vendors: {
    letter: "9",
    names: ["Corner Bakery", "Green Basket", "Lantern Cinema", "Brightwater Energy", "Maple Street Studio", "Harbour Rentals", "Tidewater Bank", "Pedal & Post", "Riverside Gym", "Corner Bakry"],
  },
  categories: { letter: "d", names: ["Food", "Fun", "Housing", "Interest", "Salary", "Transport", "Utilities", "Old Hobby"] },
  subCategories: { letter: "8", names: ["Bread"] },
  budgets: { letter: "b", names: ["Food", "Utilities", "Fun"] },
  schedules: { letter: "e", names: ["Harbour Rentals", "Riverside Gym"] },
  providers: { letter: "7", names: ["Practice helper"] },
  backupSchedules: { letter: "6", names: ["Every day"] },
  safetyCopies: { letter: "5", names: ["Before an import"] },
  ledgers: { letter: "f", names: ["Home Budget"] },
};

/** The fixed ID of something in the practice books, by its name. */
export const idOf = (kind, name) => {
  const { letter, names } = KINDS[kind];
  const place = names.indexOf(name);
  if (place < 0) throw new Error(`No ${name} in the practice ${kind}`);
  return practiceId(letter, place + 1);
};
