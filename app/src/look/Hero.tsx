import type { ComponentChildren } from "preact";
import { Ladder } from "./Ladder";

export interface HeroProps {
  /** A line over the title. */
  over?: string | undefined;
  title: ComponentChildren;
  /** Lines under the title. */
  about?: ComponentChildren;
  /** The screen's own heading, where the card is all there is of it. */
  isScreenTitle?: boolean;
  children?: ComponentChildren;
}

/** The one main thing of a screen: a big blue card. */
export function Hero({ over, title, about, isScreenTitle = false, children }: HeroProps) {
  const Title = isScreenTitle ? "h1" : "h2";
  return (
    <section class="hero">
      <div class="hero-top">
        <div class="hero-words">
          {over !== undefined && <p class="hero-over">{over}</p>}
          <Title class="hero-title">{title}</Title>
          {about}
        </div>
        <Ladder />
      </div>
      {children}
    </section>
  );
}
