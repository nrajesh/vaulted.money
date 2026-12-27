import {
  environmentLines,
  type EnvironmentInfo,
} from "@/utils/environmentInfo";

/** Public repository home (README, stars, source). */
export const GITHUB_REPO_URL = "https://github.com/nrajesh/vaulted.money/";
/** The docs site (docs-site/), built from the repository's Markdown. Linked from the website only. */
export const DOCS_SITE_URL = "https://docs.vaulted.money/";
export const GITHUB_REPO_ISSUES_URL =
  "https://github.com/nrajesh/vaulted.money/issues";
export const GITHUB_NEW_ISSUE_URL = `${GITHUB_REPO_ISSUES_URL}/new`;
export const SECURITY_POLICY_URL =
  "https://github.com/nrajesh/vaulted.money/security/policy";

export const FEEDBACK_KIND = {
  BUG: "bug",
  FEEDBACK: "feedback",
  VULNERABILITY: "vulnerability",
} as const;

export type FeedbackKind = (typeof FEEDBACK_KIND)[keyof typeof FEEDBACK_KIND];

interface FeedbackContext {
  pathname: string;
  /** What the app is running as and in, for the pre-filled issue. */
  environment?: EnvironmentInfo;
  /** The store build number of the iPhone or Android app, when there is one. */
  build?: string;
  /** Kept for callers that only know the shell ("Web App", "Electron App"). */
  appContext?: string;
}

interface DiagnosticsContext {
  pathname: string;
  feedbackKind: FeedbackKind;
  userAgent?: string;
  generatedAt?: string;
  environment?: EnvironmentInfo;
  /** The store build number, when there is one. */
  build?: string;
  language?: string;
  screen?: string;
  /** Used when no environment is given. */
  appContext?: string;
}

const environmentSummary = ({
  environment,
  appContext,
  build,
}: FeedbackContext) =>
  environment
    ? [
        ` - App: ${environment.channel}, v${environment.version}${build ? ` (build ${build})` : ""}`,
        ` - OS: ${environment.os}${environment.device ? ` (${environment.device})` : ""}`,
        ` - Browser: ${environment.browser}`,
      ].join("\n")
    : [
        " - OS: [e.g. macOS, Windows]",
        " - Browser: [e.g. chrome, safari]",
        ` - Version/Build (Desktop/Web): [${appContext ?? ""}]`,
      ].join("\n");

const buildBugBody = (context: FeedbackContext) => `**Describe the bug**
A clear and concise description of what the bug is.

**To Reproduce**
Steps to reproduce the behavior:
1. Go to '${context.pathname}'
2. Click on '...'
3. Scroll down to '...'
4. See error

**Expected behavior**
A clear and concise description of what you expected to happen.

**Screenshots**
If applicable, add screenshots to help explain your problem.

**Environment (filled in for you; correct it if it looks wrong):**
${environmentSummary(context)}`;

const buildFeatureBody = (
  context: FeedbackContext,
) => `**Is your feature request related to a problem? Please describe.**
A clear and concise description of what the problem is. Ex. I'm always frustrated when [...]

**Describe the solution you'd like**
A clear and concise description of what you want to happen.

**Describe alternatives you've considered**
A clear and concise description of any alternative solutions or features you've considered.

**Additional context**
Current page: ${context.pathname}
App context: ${context.environment ? `${context.environment.channel}, v${context.environment.version}` : (context.appContext ?? "")}`;

/** The address, joined when used so it is not one plain string in the page. */
export const feedbackAddress = () => ["apps", "imaginest.nl"].join("@");

/** A `mailto:` link with the report started; nothing is sent until the
 *  person presses Send in their own mail app. */
export const buildFeedbackEmail = (
  feedbackKind: FeedbackKind,
  context: FeedbackContext,
) => {
  const version = context.environment?.version;
  const subject = `[Vaulted Money${version ? ` ${version}` : ""}] ${
    feedbackKind === FEEDBACK_KIND.BUG ? "Bug report" : "Feedback"
  }`;
  const body = `\n\n\n---\nScreen: ${context.pathname}\n${environmentSummary(context)}`;
  return `mailto:${feedbackAddress()}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
};

export const buildGitHubFeedbackUrl = (
  feedbackKind: FeedbackKind,
  context: FeedbackContext,
) => {
  if (feedbackKind === FEEDBACK_KIND.VULNERABILITY) {
    return SECURITY_POLICY_URL;
  }

  const params = new URLSearchParams();
  const isBug = feedbackKind === FEEDBACK_KIND.BUG;

  params.set("template", isBug ? "bug_report.md" : "feature_request.md");
  params.set("title", isBug ? "[Bug]: " : "[Feature Request]: ");
  params.set("body", isBug ? buildBugBody(context) : buildFeatureBody(context));

  return `${GITHUB_NEW_ISSUE_URL}?${params.toString()}`;
};

export const buildFeedbackDiagnostics = ({
  pathname,
  appContext,
  feedbackKind,
  userAgent,
  generatedAt,
  environment,
  build,
  language,
  screen,
}: DiagnosticsContext) => {
  const timestamp = generatedAt ?? new Date().toISOString();
  const agent =
    userAgent ??
    (typeof navigator !== "undefined" ? navigator.userAgent : "N/A");

  return [
    "Vaulted Money Diagnostics",
    `Type: ${feedbackKind}`,
    `Route: ${pathname}`,
    ...(environment
      ? environmentLines(environment, { build, language, screen })
      : [`App: ${appContext ?? "N/A"}`]),
    `Timestamp: ${timestamp}`,
    `User Agent: ${agent}`,
  ].join("\n");
};

/**
 * Polar checkout for the paid desktop app (EUR 9.99, VAT included). Shown on
 * the website only: the app builds compile the homepage out.
 */
export const DESKTOP_CHECKOUT_URL =
  "https://buy.polar.sh/polar_cl_E7s1fI8QHCxTneRzbXv2aSxcn0FpUuoBISI7M0cpuNB";

/** Latest GitHub release: the free desktop downloads (signed macOS DMGs,
 *  Windows and Linux installers) and their checksums. */
export const GITHUB_LATEST_RELEASE_URL =
  "https://github.com/nrajesh/vaulted.money/releases/latest";

/** Public TestFlight link: anyone can join the iPhone and iPad beta free. */
export const TESTFLIGHT_BETA_URL = "https://testflight.apple.com/join/U96ZgPyY";
