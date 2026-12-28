"""Draws made-up bills for the bill-scan video (videos/bills.json).

    python3 lib/bills.py --out out/bills

Every shop and item is invented (no real brands). Dates are counted back from
today, so the video never holds a fixed date. The last bill has a coffee
stain over its total, on purpose, so the scan cannot read it and the review
screen asks for it.
"""
import argparse
import datetime
import os

from PIL import Image, ImageDraw, ImageFont

FONT = "/System/Library/Fonts/Supplemental/Courier New.ttf"
BOLD = "/System/Library/Fonts/Supplemental/Courier New Bold.ttf"

BILLS = [
    {
        "file": "greenleaf-grocers.png",
        "shop": "GREENLEAF GROCERS",
        "address": "14 Orchard Lane",
        "days": 0,
        "items": [("Apples 1kg", "3.20"), ("Rye bread", "2.85"), ("Oat milk", "1.95"), ("Honey 350g", "5.40")],
        "total": "13.40",
    },
    {
        # Written with a decimal comma: the scan takes the separator from the bill.
        "file": "harbour-hardware.png",
        "shop": "HARBOUR HARDWARE",
        "address": "Kade 7",
        "days": 0,
        "items": [("Wood screws", "4,60"), ("Paint brush", "6,90"), ("Wall paint 2,5L", "31,30")],
        "total": "42,80",
    },
    {
        "file": "corner-cafe.png",
        "shop": "THE CORNER CAFE",
        "address": "2 Mill Street",
        "days": 0,
        "items": [("Flat white", "3.10"), ("Cinnamon bun", "2.90")],
        "total": "6.00",
        "faint": True,
    },
]


def draw(bill, out_dir):
    now = os.environ.get("PRETEND_NOW")
    today = datetime.date.fromisoformat(now[:10]) if now else datetime.date.today()
    day = today - datetime.timedelta(days=bill["days"])
    width, height = 620, 300 + 46 * len(bill["items"]) + 260
    image = Image.new("RGB", (width, height), "#fbfaf6")
    pen = ImageDraw.Draw(image)
    font, bold, big = ImageFont.truetype(FONT, 28), ImageFont.truetype(BOLD, 36), ImageFont.truetype(BOLD, 34)
    ink = "#1d1d1b"

    def centre(text, y, face):
        w = pen.textlength(text, font=face)
        pen.text(((width - w) / 2, y), text, fill=ink, font=face)

    centre(bill["shop"], 50, bold)
    centre(bill["address"], 100, font)
    centre(day.strftime("%d %b %Y") + "  10:42", 145, font)
    y = 220
    pen.line((40, y - 20, width - 40, y - 20), fill=ink, width=2)
    for name, price in bill["items"]:
        pen.text((50, y), name, fill=ink, font=font)
        pen.text((width - 50 - pen.textlength(price, font=font), y), price, fill=ink, font=font)
        y += 46
    pen.line((40, y + 10, width - 40, y + 10), fill=ink, width=2)
    y += 40
    pen.text((50, y), "TOTAL", fill=ink, font=big)
    # The faint bill's total is a coffee-stained smudge the scan cannot read.
    total_ink = "#ddd8cc" if bill.get("faint") else ink
    pen.text((width - 50 - pen.textlength(bill["total"], font=big), y), bill["total"], fill=total_ink, font=big)
    if bill.get("faint"):
        pen.ellipse((width - 230, y - 40, width - 30, y + 80), fill="#e8dcc4")
    centre("Thank you!", y + 110, font)
    image.save(os.path.join(out_dir, bill["file"]))


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--out", required=True)
    args = parser.parse_args()
    os.makedirs(args.out, exist_ok=True)
    for bill in BILLS:
        draw(bill, args.out)


if __name__ == "__main__":
    main()
