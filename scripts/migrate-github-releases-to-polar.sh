#!/usr/bin/env bash
set -euo pipefail

# Migrate GitHub Releases to Polar by:
#   1. Optionally backing up existing release binary assets locally (so you can
#      upload any missing versions to Polar File Downloads).
#   2. Removing binary assets from published GitHub Releases (or converting
#      releases to Drafts) WITHOUT deleting git tags or source code archives.
#   3. Appending a Polar download/purchase notice to release notes (idempotent).
#   4. Deleting prior GitHub Actions artifacts, except for the MCP bundle and
#      store screenshots.
#
# Defaults to --dry-run. Pass --apply to make changes.
#
# Requirements:
#   - GitHub CLI (`gh`) authenticated with repo write access
#   - `jq`

REPO="nrajesh/vaulted.money"
POLAR_CHECKOUT_URL="https://buy.polar.sh/polar_cl_E7s1fI8QHCxTneRzbXv2aSxcn0FpUuoBISI7M0cpuNB"
POLAR_PORTAL_URL="https://polar.sh/imaginest/portal"
NOTICE_MARKER="<!-- polar-download-notice -->"

MODE="delete-assets" # delete-assets | draft
APPLY=false
ONLY_WITH_ASSETS=false
TARGET_TAG=""
BACKUP_DIR=""

usage() {
  cat <<EOF
Usage: $(basename "$0") [options]

Options:
  --repo <owner/name>     GitHub repository (default: $REPO)
  --tag <tag>             Only process a single release tag (default: all releases)
  --mode <mode>           delete-assets (default) | draft
                            delete-assets: deletes uploaded binary assets and updates
                                           release notes (tags & source archives stay public)
                            draft:         marks releases as draft (hides release & assets
                                           from public; tags & git history stay intact)
  --backup-dir <dir>      Download existing assets to <dir>/<tag>/ before deleting
  --only-with-assets      Skip releases that have no uploaded binary assets
  --apply                 Actually perform changes (default is dry-run)
  -h, --help              Show this help
EOF
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --repo)
      REPO="$2"
      shift 2
      ;;
    --tag)
      TARGET_TAG="$2"
      shift 2
      ;;
    --mode)
      MODE="$2"
      shift 2
      ;;
    --backup-dir)
      BACKUP_DIR="$2"
      shift 2
      ;;
    --only-with-assets)
      ONLY_WITH_ASSETS=true
      shift
      ;;
    --apply)
      APPLY=true
      shift
      ;;
    -h|--help)
      usage
      exit 0
      ;;
    *)
      echo "Unknown option: $1" >&2
      usage
      exit 1
      ;;
  esac
done

if [[ "$MODE" != "delete-assets" && "$MODE" != "draft" ]]; then
  echo "Invalid --mode: $MODE (expected 'delete-assets' or 'draft')" >&2
  exit 1
fi

for cmd in gh jq; do
  if ! command -v "$cmd" >/dev/null 2>&1; then
    echo "Missing required command: $cmd" >&2
    exit 1
  fi
done

MICROSOFT_STORE_URL="${MICROSOFT_STORE_URL:-https://apps.microsoft.com/detail/9PHL3WTBL6C4}"
MS_LINE="[![Microsoft Store](https://img.shields.io/badge/Microsoft_Store-Download-0078D4?logo=microsoft&style=flat-square)](${MICROSOFT_STORE_URL})"

APP_STORE_URL="${APP_STORE_URL:-https://apps.apple.com/app/vaulted-money/id6837669703}"
IOS_LINE="[![App Store](https://img.shields.io/badge/App_Store-Download-0D96F6?logo=apple&style=flat-square)](${APP_STORE_URL}) (not available in mainland China)"

PLAY_STORE_URL="${PLAY_STORE_URL:-https://play.google.com/store/apps/details?id=com.vaultedmoney.android}"
ANDROID_LINE="[![Google Play](https://img.shields.io/badge/Google_Play-Download-414141?logo=google-play&style=flat-square)](${PLAY_STORE_URL}) (not available in mainland China)"

POLAR_NOTICE=$(cat <<EOF
$NOTICE_MARKER
> **Paid downloads have moved to Polar & the App Stores**
>
> Store apps and desktop installers are paid; prices vary by country. [The browser edition remains free](https://vaulted.money/ledgers).
>
> - **Desktop (macOS, Windows, Linux):** [Buy on Polar (paid)]($POLAR_CHECKOUT_URL) · Already bought? [Polar customer portal]($POLAR_PORTAL_URL)
> - **Windows (Microsoft Store):** $MS_LINE
> - **iPhone & iPad (App Store):** $IOS_LINE
> - **Android (Google Play):** $ANDROID_LINE
>
> Source code, \`vaulted-money.mcpb\`, and store screenshots remain on GitHub Releases.
EOF
)

echo "Repository : $REPO"
echo "Mode       : $MODE"
echo "Dry run    : $([[ "$APPLY" == "true" ]] && echo "NO (applying changes)" || echo "YES (no changes will be made)")"
[[ -n "$TARGET_TAG" ]] && echo "Target tag : $TARGET_TAG"
[[ -n "$BACKUP_DIR" ]] && echo "Backup dir : $BACKUP_DIR"
[[ "$ONLY_WITH_ASSETS" == "true" ]] && echo "Filter     : only releases with uploaded assets"
echo ""

if [[ -n "$TARGET_TAG" ]]; then
  RELEASES_JSON=$(gh api "repos/$REPO/releases/tags/$TARGET_TAG" | jq -s '.')
else
  RELEASES_JSON=$(gh api --paginate "repos/$REPO/releases?per_page=100" | jq -s 'add // []')
fi

COUNT=$(echo "$RELEASES_JSON" | jq 'length')
echo "Found $COUNT release(s)."
echo ""

echo "$RELEASES_JSON" | jq -c '.[]' | while IFS= read -r release; do
  TAG=$(echo "$release" | jq -r '.tag_name')
  IS_DRAFT=$(echo "$release" | jq -r '.draft')
  BODY=$(echo "$release" | jq -r '.body // ""')
  ASSET_COUNT=$(echo "$release" | jq '.assets | length')

  if [[ "$ONLY_WITH_ASSETS" == "true" && "$ASSET_COUNT" -eq 0 ]]; then
    echo "=== $TAG (skipped: no uploaded assets) ==="
    echo ""
    continue
  fi

  echo "=== $TAG (draft=$IS_DRAFT, assets=$ASSET_COUNT) ==="

  # 1. Optional backup of binary assets before deleting
  if [[ -n "$BACKUP_DIR" && "$ASSET_COUNT" -gt 0 ]]; then
    DEST="$BACKUP_DIR/$TAG"
    echo "  [backup] Downloading $ASSET_COUNT asset(s) to $DEST"
    if [[ "$APPLY" == "true" ]]; then
      mkdir -p "$DEST"
      gh release download "$TAG" --repo "$REPO" --dir "$DEST" --clobber
    fi
  fi

  # 2. Add or refresh the store notice, preserving the release notes after it.
  RELEASE_BODY="$BODY"
  if [[ "$RELEASE_BODY" == *"$NOTICE_MARKER"* ]]; then
    NOTICE_END='> Source code, `vaulted-money.mcpb`, and store screenshots remain on GitHub Releases.'
    PREFIX="${RELEASE_BODY%%"$NOTICE_MARKER"*}"
    AFTER_MARKER="${RELEASE_BODY#*"$NOTICE_MARKER"}"
    if [[ "$AFTER_MARKER" != *"$NOTICE_END"* ]]; then
      echo "  [notes]  Refusing to replace malformed notice (missing closing line)" >&2
      exit 1
    fi
    SUFFIX="${AFTER_MARKER#*"$NOTICE_END"}"
    while [[ "$SUFFIX" == $'\n'* ]]; do SUFFIX="${SUFFIX#$'\n'}"; done
    RELEASE_BODY="${PREFIX}${SUFFIX}"
  fi
  if [[ -n "$RELEASE_BODY" ]]; then
    NEW_BODY="${POLAR_NOTICE}"$'\n\n'"${RELEASE_BODY}"
  else
    NEW_BODY="${POLAR_NOTICE}"
  fi
  echo "  [notes]  Updating Polar and store links"
  if [[ "$APPLY" == "true" && "$NEW_BODY" != "$BODY" ]]; then
    gh release edit "$TAG" --repo "$REPO" --notes "$NEW_BODY" >/dev/null
  fi

  # 3. Hide or remove binary assets (tags and git source archives are untouched)
  if [[ "$MODE" == "draft" ]]; then
    if [[ "$IS_DRAFT" == "false" ]]; then
      echo "  [draft]  Marking release as draft"
      if [[ "$APPLY" == "true" ]]; then
        gh release edit "$TAG" --repo "$REPO" --draft >/dev/null
      fi
    else
      echo "  [draft]  Already a draft, skipping"
    fi
  else
    if [[ "$ASSET_COUNT" -gt 0 ]]; then
      echo "$release" | jq -r '.assets[] | "\(.id)\t\(.name)"' | while IFS=$'\t' read -r ASSET_ID ASSET_NAME; do
      case "$ASSET_NAME" in
          vaulted-money.mcpb|vaulted-money-store-screenshots.zip)
            echo "  [asset]  Keeping $ASSET_NAME (id=$ASSET_ID)"
            continue
            ;;
        esac
        echo "  [asset]  Deleting $ASSET_NAME (id=$ASSET_ID)"
        if [[ "$APPLY" == "true" ]]; then
          gh api -X DELETE "repos/$REPO/releases/assets/$ASSET_ID" >/dev/null
        fi
      done
    else
      echo "  [asset]  No uploaded assets to delete"
    fi
  fi

  echo ""
done

# Workflow artifacts are separate from release assets and can also expose
# installable packages. Purge them across all historical runs so only MCPB and
# store screenshots remain downloadable anywhere in Actions.
echo "Checking GitHub Actions artifacts..."
ARTIFACTS_JSON=$(gh api --paginate "repos/$REPO/actions/artifacts?per_page=100" | jq -s '[.[].artifacts[]?]')
echo "$ARTIFACTS_JSON" | jq -c '.[]' | while IFS= read -r artifact; do
  ARTIFACT_ID=$(echo "$artifact" | jq -r '.id')
  ARTIFACT_NAME=$(echo "$artifact" | jq -r '.name')
  ARTIFACT_EXPIRED=$(echo "$artifact" | jq -r '.expired')
  case "$ARTIFACT_NAME" in
    vaulted-money.mcpb|vaulted-money-store-screenshots.zip)
      echo "  [artifact] Keeping $ARTIFACT_NAME (id=$ARTIFACT_ID)"
      continue
      ;;
  esac
  echo "  [artifact] Deleting $ARTIFACT_NAME (id=$ARTIFACT_ID, expired=$ARTIFACT_EXPIRED)"
  if [[ "$APPLY" == "true" ]]; then
    gh api -X DELETE "repos/$REPO/actions/artifacts/$ARTIFACT_ID" >/dev/null
  fi
done

if [[ "$APPLY" == "false" ]]; then
  echo "Dry run complete. Re-run with --apply to execute these changes."
fi
