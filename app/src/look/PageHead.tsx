import type { ComponentChildren } from "preact";

/** The top of a tab's screen: its name, and what stands at the end of the line. */
export const PageHead = (props: { title: string; children?: ComponentChildren }) => (
  <header class="page-head">
    <h1>{props.title}</h1>
    {props.children}
  </header>
);
