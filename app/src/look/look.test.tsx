import { cleanup, render, screen } from "@testing-library/preact";
import { afterEach, describe, expect, it } from "vitest";
import { Hero } from "./Hero";
import { Icon, ICON_NAMES } from "./Icon";
import { Meter, Ring, shareOf } from "./Meter";
import { Row, Rows } from "./Rows";

afterEach(cleanup);

describe("an icon", () => {
  it("beside a word is hidden from a screen reader; alone it has a name", () => {
    const { container } = render(<Icon name="save" />);
    expect(container.querySelector("svg")?.getAttribute("aria-hidden")).toBe("true");
    render(<Icon name="close" label="Close" />);
    expect(screen.getByRole("img", { name: "Close" })).toBeTruthy();
  });

  it("is drawn in the app, each its own", () => {
    const { container } = render(
      <>
        {ICON_NAMES.map((name) => (
          <Icon key={name} name={name} />
        ))}
      </>,
    );
    const paths = [...container.querySelectorAll("path")].map((path) => path.getAttribute("d"));
    expect(new Set(paths).size).toBe(ICON_NAMES.length);
    expect(container.querySelector("image, use, img")).toBeNull();
  });
});

describe("a row", () => {
  it("that leads somewhere is named by its title, and the rest is read after it", () => {
    render(
      <Rows>
        <Row icon="save" title="Keep a copy" about="On this device" end="Now" href="#/settings" />
      </Rows>,
    );
    const link = screen.getByRole("link", { name: "Keep a copy" });
    const said = (link.getAttribute("aria-describedby") ?? "")
      .split(" ")
      .map((id) => document.getElementById(id)?.textContent);
    expect(said).toEqual(["On this device", "Now"]);
  });

  it("that is only read is no link, and shows a tick once it is done", () => {
    const { container } = render(
      <Rows>
        <Row icon="review" title="Reviews" isDone />
      </Rows>,
    );
    expect(screen.queryByRole("link")).toBeNull();
    expect(container.querySelector(".tile--done")).not.toBeNull();
  });
});

describe("a bar", () => {
  it("without a name of its own is only a picture of the words beside it", () => {
    const { container } = render(<Meter value={2} max={5} />);
    expect(container.querySelector(".track")?.getAttribute("aria-hidden")).toBe("true");
    render(<Meter value={2} max={5} label="Unit 1 learned" />);
    const bar = screen.getByRole("meter", { name: "Unit 1 learned" });
    expect([bar.getAttribute("aria-valuenow"), bar.getAttribute("aria-valuemax")]).toEqual([
      "2",
      "5",
    ]);
  });

  it("is empty where there is nothing to count, and never longer than whole", () => {
    expect([shareOf(0, 0), shareOf(1, 4), shareOf(4, 4), shareOf(5, 4)]).toEqual([0, 25, 100, 100]);
  });
});

describe("the ring", () => {
  it("is a picture; its number is read from the words in it", () => {
    const { container } = render(
      <Ring value={4} max={10}>
        <strong>4</strong> of 10
      </Ring>,
    );
    expect(container.querySelector(".ring svg")?.getAttribute("aria-hidden")).toBe("true");
    expect(container.querySelector(".ring p")?.textContent).toBe("4 of 10");
  });
});

describe("the blue card", () => {
  it("shows Redel's own picture, a ladder, only to look at", () => {
    const { container } = render(<Hero over="Unit 1" title="Tere" />);
    expect(screen.getByRole("heading", { level: 2, name: "Tere" })).toBeTruthy();
    expect(container.querySelector(".ladder-picture")?.getAttribute("aria-hidden")).toBe("true");
  });
});
