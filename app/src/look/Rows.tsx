import type { ComponentChildren } from "preact";
import { useId } from "preact/hooks";
import { Icon, type IconName } from "./Icon";

/** A card with a row for each thing. */
export const Rows = (props: { children: ComponentChildren; label?: string }) => (
  <ul class="rows" aria-label={props.label}>
    {props.children}
  </ul>
);

/** An icon on its pale square; a tick on green once the thing is done. */
export const Tile = ({ icon, isDone = false }: { icon: IconName; isDone?: boolean }) => (
  <span class={isDone ? "tile tile--done" : "tile"}>
    <Icon name={isDone ? "check" : icon} size={22} />
  </span>
);

export interface RowProps {
  icon?: IconName;
  title: ComponentChildren;
  /** A few words under the title. */
  about?: ComponentChildren;
  /** What stands at the end, such as the minutes it takes. */
  end?: ComponentChildren;
  /** Where it leads; such a row ends with an arrow. */
  href?: string;
  isDone?: boolean;
  onClick?: () => void;
}

/** One thing: an icon, its name, a few words, and what stands at its end. */
export function Row({ icon, title, about, end, href, isDone = false, onClick }: RowProps) {
  const id = useId();
  const more = [
    ...(about === undefined ? [] : [`${id}-about`]),
    ...(end === undefined ? [] : [`${id}-end`]),
  ].join(" ");
  const inside = (
    <>
      {icon !== undefined && <Tile icon={icon} isDone={isDone} />}
      <span class="row-words">
        <span class="row-title" id={id}>
          {title}
        </span>
        {about !== undefined && (
          <span class="row-about" id={`${id}-about`}>
            {about}
          </span>
        )}
      </span>
      {end !== undefined && (
        <span class="row-end" id={`${id}-end`}>
          {end}
        </span>
      )}
      {(href !== undefined || onClick !== undefined) && <Icon name="next" size={20} />}
    </>
  );
  // What is tapped is named by its title alone; the rest is read after it.
  const named = { "aria-labelledby": id, "aria-describedby": more === "" ? undefined : more };
  return (
    <li>
      {href !== undefined ? (
        <a class="row" href={href} onClick={onClick} {...named}>
          {inside}
        </a>
      ) : onClick !== undefined ? (
        <button type="button" class="row" onClick={onClick} {...named}>
          {inside}
        </button>
      ) : (
        <div class="row">{inside}</div>
      )}
    </li>
  );
}
