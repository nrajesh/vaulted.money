/**
 * Quick hide, desktop side.
 *
 * The hidden state lives here, in the main process, because the Local API
 * lives here: while the app is hidden every API request is answered with
 * `423 locked`, so a script cannot read what the screen hides.
 *
 * Rules this class keeps:
 * - Hiding writes the file first and then flips memory, so a crash right
 *   after "hide" restarts hidden. Showing flips memory first and writes the
 *   file after, so a crash right after "unlock" also restarts hidden. Either
 *   way a crash errs on the hidden side.
 * - The state is read before the API server starts, so a restart cannot open
 *   a gap.
 * - The only way to show the app again is `unlock` (which asks for Touch ID
 *   on a Mac that has it) or `unlockWithout` (the way past a method that
 *   stopped working). The renderer can ask to hide, never to show.
 */

export type DesktopUnlockMethod = "biometric" | "click";
export type DesktopUnlockOutcome = "ok" | "cancelled" | "failed";

export interface TouchIdPrompt {
  /** False on a Mac without Touch ID, or when it cannot be used right now. */
  available: () => boolean;
  /** Resolves when the person is recognised; rejects when they are not. */
  prompt: (reason: string) => Promise<void>;
}

export interface QuickHideStateDeps {
  readHidden: () => boolean;
  writeHidden: (hidden: boolean) => void;
  /** Null where the system has no prompt (Windows, Linux). */
  touchId: TouchIdPrompt | null;
}

/** Electron reports a dismissed Touch ID sheet as an error with this wording. */
const looksCancelled = (error: unknown) =>
  /cancel/i.test(error instanceof Error ? error.message : String(error));

export class QuickHideState {
  private hidden: boolean;
  private listeners = new Set<(hidden: boolean) => void>();

  constructor(private readonly deps: QuickHideStateDeps) {
    this.hidden = deps.readHidden();
  }

  isHidden = () => this.hidden;

  /** Decided when asked, never remembered: Touch ID can come and go. */
  method(): DesktopUnlockMethod {
    try {
      return this.deps.touchId?.available() ? "biometric" : "click";
    } catch {
      return "click";
    }
  }

  onChange(listener: (hidden: boolean) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private set(hidden: boolean) {
    if (hidden === this.hidden) return;
    const save = () => {
      try {
        this.deps.writeHidden(hidden);
      } catch (error) {
        console.error("[quick-hide] Could not save the hidden state", error);
      }
    };
    const apply = () => {
      this.hidden = hidden;
      this.listeners.forEach((listener) => listener(hidden));
    };
    // Hiding: file first. Showing: memory first. A crash errs on hidden.
    if (hidden) {
      save();
      apply();
    } else {
      apply();
      save();
    }
  }

  hide() {
    this.set(true);
  }

  async unlock(reason: string): Promise<DesktopUnlockOutcome> {
    if (!this.hidden) return "ok";
    if (this.method() === "biometric" && this.deps.touchId) {
      try {
        await this.deps.touchId.prompt(reason);
      } catch (error) {
        return looksCancelled(error) ? "cancelled" : "failed";
      }
    }
    this.set(false);
    return "ok";
  }

  /** The way past a method that stopped working. */
  unlockWithout() {
    this.set(false);
  }
}
