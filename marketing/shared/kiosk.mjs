/** An invented coffee kiosk and a plain bank card: no brands, and clearly a drawing. */
export const kiosk = (
  amount,
) => `<svg class="kiosk" viewBox="0 0 900 900" aria-hidden="true">
  <defs><linearGradient id="kc" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#38bdf8"/><stop offset="1" stop-color="#0f766e"/></linearGradient>
  <clipPath id="ka"><path d="M70 120h760v70a47.5 47.5 0 0 1-95 0a47.5 47.5 0 0 1-95 0a47.5 47.5 0 0 1-95 0a47.5 47.5 0 0 1-95 0a47.5 47.5 0 0 1-95 0a47.5 47.5 0 0 1-95 0a47.5 47.5 0 0 1-95 0a47.5 47.5 0 0 1-95 0z"/></clipPath></defs>
  <rect x="104" y="180" width="692" height="470" rx="10" fill="#10233a"/>
  <rect x="104" y="180" width="22" height="640" fill="#27425f"/><rect x="774" y="180" width="22" height="640" fill="#27425f"/>
  <g clip-path="url(#ka)">${[0, 1, 2, 3, 4, 5, 6, 7].map((i) => `<rect x="${70 + i * 95}" y="110" width="95" height="140" fill="${i % 2 ? "#f1f5f9" : "#fb923c"}"/>`).join("")}</g>
  <rect x="300" y="40" width="300" height="86" rx="16" fill="#0b1728" stroke="#fb923c" stroke-width="5"/>
  <text x="450" y="99" text-anchor="middle" font-size="46" font-weight="800" fill="#fde68a" font-family="Inter,system-ui,sans-serif" letter-spacing="5">COFFEE</text>
  <g><rect x="160" y="330" width="230" height="10" rx="5" fill="#27425f"/><rect x="180" y="282" width="34" height="48" rx="6" fill="#5eead4" opacity=".55"/><rect x="226" y="294" width="34" height="36" rx="6" fill="#fb923c" opacity=".6"/><rect x="272" y="276" width="34" height="54" rx="6" fill="#38bdf8" opacity=".5"/></g>
  <rect x="60" y="640" width="780" height="40" rx="10" fill="#c08457"/><rect x="90" y="680" width="720" height="180" fill="#7c4a2d"/>
  ${[0, 1, 2, 3, 4]
    .map(
      (i) =>
        `<rect x="${234 + i * 144}" y="680" width="5" height="180" fill="#5f3722"/>`,
    )
    .slice(0, 4)
    .join("")}
  <g class="steam" fill="none" stroke="#e2e8f0" stroke-width="8" stroke-linecap="round"><path d="M232 452q-16-22 0-44t0-44"/><path d="M272 452q-16-22 0-44t0-44"/></g>
  <path d="M184 490h136l-16 150h-104z" fill="#f8fafc"/><rect x="174" y="470" width="156" height="26" rx="9" fill="#cbd5e1"/><path d="M191 545h122l-6 56h-110z" fill="#fb923c"/>
  <g><rect x="440" y="370" width="230" height="280" rx="26" fill="#1e293b" stroke="#64748b" stroke-width="5"/>
    <rect x="462" y="394" width="186" height="112" rx="12" fill="#d1fae5"/>
    <g class="due"><text x="555" y="468" text-anchor="middle" font-size="50" font-weight="800" fill="#0f172a" font-family="Inter,system-ui,sans-serif">${amount}</text></g>
    <g class="paid"><rect x="462" y="394" width="186" height="112" rx="12" fill="#10b981"/><text x="555" y="468" text-anchor="middle" font-size="48" font-weight="800" fill="#fff" font-family="Inter,system-ui,sans-serif">Paid ✓</text></g>
    ${[0, 1, 2].map((r) => [0, 1, 2].map((c) => `<rect x="${474 + c * 60}" y="${526 + r * 36}" width="42" height="24" rx="7" fill="#475569"/>`).join("")).join("")}</g>
  <g class="card"><rect x="560" y="440" width="270" height="170" rx="18" fill="url(#kc)" stroke="#e0f2fe" stroke-width="3"/><rect x="590" y="490" width="46" height="36" rx="7" fill="#fde68a"/><rect x="590" y="556" width="150" height="12" rx="6" fill="#e0f2fe" opacity=".8"/><rect x="590" y="578" width="90" height="12" rx="6" fill="#e0f2fe" opacity=".5"/></g>
</svg>`;
