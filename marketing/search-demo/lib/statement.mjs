#!/usr/bin/env node
/**
 * Draws the made-up bank statement the statement-import video opens:
 * invented shops, dates counted back from today, a balance column, one row
 * with no description (so the app marks it red) and a password on the file.
 *
 *   node lib/statement.mjs --out out/statement --password demo-2026
 *
 * Several payees carry a word the stand-in AI provider knows (bakery, cafe,
 * book, ...), so "Suggest categories" has something to answer.
 */
import { jsPDF } from "jspdf";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const arg = (name, fallback) => {
  const at = process.argv.indexOf(`--${name}`);
  return at > 0 ? process.argv[at + 1] : fallback;
};
const outDir = arg("out", "out/statement");
const password = arg("password", "demo-2026");

// [days before today, description, amount]; positive is money in.
const ROWS = [
  [27, "Salary Example Ltd", 3200],
  [26, "Rent Harbour Homes", -1150],
  [24, "Corner Bakery", -6.4],
  [23, "Harbour Cafe", -4.8],
  [21, "Metro Transit", -32],
  [19, "Book Nook", -18.5],
  [18, "", -42.1],
  [16, "City Pharmacy", -12.75],
  [15, "Lumen Cinema", -24],
  [13, "Peak Fitness", -39],
  [11, "Petal Florist", -27.5],
  [9, "Corner Bakery", -5.2],
  [7, "Paws Vet", -65],
  [5, "Harbour Cafe", -3.9],
  [3, "Refund Book Nook", 18.5],
  [2, "Metro Transit", -16],
];

const day = (back) => {
  const d = new Date(process.env.PRETEND_NOW ?? Date.now());
  d.setDate(d.getDate() - back);
  return `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}/${d.getFullYear()}`;
};
const money = (n) => n.toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const doc = new jsPDF({
  encryption: { userPassword: password, ownerPassword: `${password}-owner`, userPermissions: ["print"] },
});
doc.setFontSize(14);
doc.text("Example Bank - Current account statement", 10, 14);
doc.setFontSize(9);
const header = ["Date", "Description", "Withdrawal", "Deposit", "Balance"];
const x = [10, 40, 120, 150, 180];
header.forEach((h, i) => doc.text(h, x[i], 28));
let y = 34;
let balance = 850;
doc.text(day(28), x[0], y);
doc.text("Opening balance", x[1], y);
doc.text(money(balance), x[4], y);
for (const [back, text, amount] of ROWS) {
  y += 6;
  balance += amount;
  doc.text(day(back), x[0], y);
  if (text) doc.text(text, x[1], y);
  doc.text(money(Math.abs(amount)), amount < 0 ? x[2] : x[3], y);
  doc.text(money(balance), x[4], y);
}
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, "example-bank-statement.pdf"), Buffer.from(doc.output("arraybuffer")));
console.log(`statement: ${join(outDir, "example-bank-statement.pdf")}`);
