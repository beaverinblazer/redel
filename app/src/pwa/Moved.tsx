import { useState } from "preact/hooks";
import { HOME, OLD_HOST } from "../home";
import type { KeyValueStorage } from "../progress/store";
import { BACKUP_HASH } from "../screens";

export const MOVED_DISMISSED_KEY = "redel.moved-dismissed";

/** At the old address only: where the app's home is, and how progress gets there. */
export function Moved({ host, storage }: { host: string; storage: KeyValueStorage }) {
  const [dismissed, setDismissed] = useState(() => storage.getItem(MOVED_DISMISSED_KEY) !== null);
  if (host !== OLD_HOST || dismissed) return null;
  return (
    <aside class="line" aria-label="New address">
      <p class="aside">
        Redel&apos;s home is now <a href={HOME}>{HOME}</a>. To bring your progress along: Export
        here, in <a href={BACKUP_HASH}>Settings</a>, and Import there.
      </p>
      <button
        type="button"
        class="button button--quiet"
        onClick={() => {
          storage.setItem(MOVED_DISMISSED_KEY, "1");
          setDismissed(true);
        }}
      >
        Hide
      </button>
    </aside>
  );
}
