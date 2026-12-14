#!/usr/bin/env bash
# Puts the "where to buy" notice (Polar, Microsoft Store, App Store, Google
# Play) at the top of a GitHub release's notes, replacing an older copy.
# Used by release.yml and polar-upload.yml. Needs RELEASE_TAG, GH_TOKEN and
# GH_REPO; the store URLs fall back to the live listings.
set -euo pipefail

marker="<!-- polar-download-notice -->"
body=$(gh release view "$RELEASE_TAG" --json body --jq '.body // ""')

ms_url="${MICROSOFT_STORE_URL:-https://apps.microsoft.com/detail/9PHL3WTBL6C4}"
ms_line="[![Microsoft Store](https://img.shields.io/badge/Microsoft_Store-Download-0078D4?logo=microsoft&style=flat-square)](${ms_url})"

app_store_url="${APP_STORE_URL:-https://apps.apple.com/app/vaulted-money/id6837669703}"
ios_line="[![App Store](https://img.shields.io/badge/App_Store-Download-0D96F6?logo=apple&style=flat-square)](${app_store_url}) (not available in mainland China)"

play_store_url="${PLAY_STORE_URL:-https://play.google.com/store/apps/details?id=com.vaultedmoney.android}"
android_line="[![Google Play](https://img.shields.io/badge/Google_Play-Download-414141?logo=google-play&style=flat-square)](${play_store_url}) (not available in mainland China)"

notice=$(cat <<EOF
$marker
> **Paid downloads have moved to Polar & the App Stores**
>
> Store apps and desktop installers are paid; prices vary by country. [The browser edition remains free](https://vaulted.money/ledgers).
>
> - **Desktop (macOS, Linux):** [Buy on Polar (paid)](https://buy.polar.sh/polar_cl_E7s1fI8QHCxTneRzbXv2aSxcn0FpUuoBISI7M0cpuNB) · Already bought? [Polar customer portal](https://polar.sh/imaginest/portal)
> - **Windows (Microsoft Store):** $ms_line
> - **iPhone & iPad (App Store):** $ios_line
> - **Android (Google Play):** $android_line
>
> Source code, \`vaulted-money.mcpb\`, and store screenshots remain on GitHub Releases.
EOF
)
if [[ "$body" == *"$marker"* ]]; then
  old_end='> Source code, `vaulted-money.mcpb`, and store screenshots remain on GitHub Releases.'
  prefix="${body%%"$marker"*}"
  after_marker="${body#*"$marker"}"
  if [[ "$after_marker" != *"$old_end"* ]]; then
    echo "Found the notice marker without its closing line; refusing to overwrite the release notes." >&2
    exit 1
  fi
  suffix="${after_marker#*"$old_end"}"
  while [[ "$suffix" == $'\n'* ]]; do suffix="${suffix#$'\n'}"; done
  body="${prefix}${suffix}"
fi
if [[ -n "$body" ]]; then
  new_body="${notice}"$'\n\n'"${body}"
else
  new_body="${notice}"
fi
gh release edit "$RELEASE_TAG" --notes "$new_body"
