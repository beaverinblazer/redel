import type { Back } from "./back";
import { Icon } from "./look/Icon";

/** The Back link at the top of a screen outside the tabs: 44px, reached by the keyboard. */
export function BackLink({ back }: { back: Back }) {
  return (
    <a class="back-link" href={back.href} aria-label={`Back to ${back.label}`}>
      <Icon name="back" />
      {back.label}
    </a>
  );
}
