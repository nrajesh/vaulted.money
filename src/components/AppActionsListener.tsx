import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Capacitor } from "@capacitor/core";
import { App } from "@capacitor/app";
import { parseAppAction } from "@/utils/appActions";

// The launch address stays readable for the whole run; act on it once.
let launchHandled = false;

/**
 * Opens the window a shortcut or Siri asked for. Mounted inside the signed-in
 * layout, so an action waits for an open ledger (and sits behind the app lock
 * until it is unlocked).
 */
export const AppActionsListener = () => {
  const navigate = useNavigate();

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    const open = (address: string | undefined) => {
      const action = address ? parseAppAction(address) : null;
      if (!action) return;
      navigate(action.type === "add-account" ? "/accounts" : "/transactions", {
        state: { appAction: action },
      });
    };
    const listening = App.addListener("appUrlOpen", ({ url }) => open(url));
    if (!launchHandled) {
      launchHandled = true;
      void App.getLaunchUrl().then((launch) => open(launch?.url));
    }
    return () => {
      void listening.then((handle) => handle.remove());
    };
  }, [navigate]);

  return null;
};
