// The coffee link: a plain link to somebody else's page. Nothing of that page is loaded here.
import { createContext } from "preact";
import { useContext } from "preact/hooks";
import "./offer.css";

/** Where it leads; while it is empty, nothing about it is shown. */
export const CoffeeAt = createContext("");

/** Its place on Help. */
export function Coffee() {
  const address = useContext(CoffeeAt);
  if (address === "") return null;
  return (
    <section>
      <p>Redel is free, with no ads and no account. If it helps you, you can say thanks.</p>
      <a class="coffee" href={address} target="_blank" rel="noreferrer">
        Buy me a coffee
      </a>
    </section>
  );
}
