// What holds a new version back: switching to it reloads the app, and would take away a half-written
// message or cut off one on its way.
import { createContext } from "preact";
import { useContext, useEffect } from "preact/hooks";

/** Holds updates back until what it returns is called. */
export type Hold = () => () => void;

export const HoldUpdates = createContext<Hold>(() => () => undefined);

/** Holds updates back while `on`, and until the component goes. */
export function useHeldUpdates(on: boolean): Hold {
  const hold = useContext(HoldUpdates);
  useEffect(() => (on ? hold() : undefined), [on, hold]);
  return hold;
}
