import { createServer } from "node:http";
import type { IncomingHttpHeaders } from "node:http";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { check } from "./files.ts";
import type { Message } from "./message.ts";
import { PDF, PHOTO, PHOTO_CLEANED, fileOf } from "./samples.ts";
import { sendTo } from "./send.ts";
import { SERVICE } from "./setting.ts";
import { standIn } from "./stand-in.ts";
import { FAILURES } from "./words.ts";

const { received, answer } = standIn();
const seen: { method: string | undefined; headers: IncomingHttpHeaders }[] = [];
const server = createServer((request, response) => {
  seen.push({ method: request.method, headers: request.headers });
  void answer(request, response);
});
let address = "";
beforeAll(async () => {
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const at = server.address();
  if (at === null || typeof at === "string") throw new Error("no port");
  address = `http://127.0.0.1:${String(at.port)}/`;
});
afterAll(() => {
  server.closeAllConnections();
  server.close();
});
beforeEach(() => {
  received.length = 0;
  seen.length = 0;
});
afterEach(() => {
  vi.restoreAllMocks();
});

const message: Message = {
  kind: "problem",
  words: "The word is wrong",
  files: [],
  about: undefined,
};
const send = (reply?: string, wait?: () => number) =>
  sendTo(
    { ...SERVICE, address: reply === undefined ? address : `${address}?reply=${reply}` },
    () => "abc123",
    wait,
  );
const ready = async (file: File) => {
  const checked = await check(file);
  if ("refused" in checked) throw new Error(checked.refused);
  return checked.sendable;
};

describe("what is sent", () => {
  it("is the kind, the words, the files, the item and the version, and nothing more", async () => {
    const files = [
      await ready(fileOf("Jane Doe at home.jpeg", PHOTO)),
      await ready(fileOf("jane.pdf", PDF)),
    ];
    const about = { kind: "sentence", id: "u01-l01-s02", title: "Tere, *Jüri*!" } as const;
    expect(await send()({ ...message, words: " The word\nis <wrong> ", files, about })).toBe(
      "sent",
    );
    // The whole of it: a file's own name, a clock or a screen size would show here.
    expect(received).toEqual([
      {
        repo: "beaverinblazer/redel",
        title: "Redel: The word is <wrong>",
        description:
          "The word\nis \\<wrong\\>\n\n**About:** sentence u01-l01-s02, “Tere, \\*Jüri\\*!”",
        category: "bug",
        attachments: [
          {
            name: "file-1.jpg",
            type: "image/jpeg",
            size: PHOTO_CLEANED.length,
            dataUrl: `data:image/jpeg;base64,${btoa(PHOTO_CLEANED)}`,
          },
          {
            name: "file-2.pdf",
            type: "application/pdf",
            size: PDF.length,
            dataUrl: `data:application/pdf;base64,${btoa(PDF)}`,
          },
        ],
        metadata: {
          appVersion: "abc123",
          viewport: { width: 0, height: 0 },
          url: "https://redel.beaverinblazer.site/",
          timestamp: "not sent",
        },
      },
    ]);
  });

  it("goes out in one request, without cookies or the page it came from", async () => {
    const asked = vi.spyOn(globalThis, "fetch");
    await send()(message);
    expect(seen.map(({ method }) => method)).toEqual(["POST"]);
    expect(asked.mock.lastCall?.[1]).toMatchObject({
      credentials: "omit",
      referrerPolicy: "no-referrer",
    });
  });

  it("is labelled by its kind: bug, enhancement or question", async () => {
    for (const kind of ["problem", "idea", "question"] as const) {
      await send()({ ...message, kind });
    }
    // The service makes the label “enhancement” of what it calls a feature.
    expect(received).toMatchObject([
      { category: "bug" },
      { category: "feature" },
      { category: "question" },
    ]);
  });
});

describe("what comes back", () => {
  it.each([
    ["tooMany", "tooMany"],
    ["notInstalled", "refused"],
    ["noIssue", "broken"],
    ["crashed", "broken"],
    ["tooLarge", "files"],
    // Not from the service, but from a hotel's network, say.
    ["strange", "unclear"],
    ["gone", "unreachable"],
  ])("%s is told as %s", async (reply, outcome) => {
    expect(await send(reply)(message)).toBe(outcome);
  });

  it("a file that the service refuses is told as such", async () => {
    const files = Array.from({ length: 6 }, () => ({
      content: new Blob(["x"], { type: "image/png" }),
      ending: "png",
    }));
    expect(await send()({ ...message, files })).toBe("files");
    const [file] = files;
    if (!file) throw new Error("no file");
    const svg = { ...file, content: new Blob(["x"], { type: "image/svg+xml" }) };
    expect(await send()({ ...message, files: [svg] })).toBe("files");
  });

  it("no answer in time is told as unclear, since the message may have arrived", async () => {
    expect(await send("none", () => 50)(message)).toBe("unclear");
  });

  it("waits longer for more to send", async () => {
    const wait = vi.fn(() => 1000);
    await send(undefined, wait)(message);
    const time = vi.spyOn(AbortSignal, "timeout");
    await send()(message);
    const files = [
      { content: new Blob(["x".repeat(3_000_000)], { type: "image/png" }), ending: "png" },
    ];
    await send()({ ...message, files });
    const [short = 0, long = 0] = time.mock.calls.map(([ms]) => ms);
    expect(short).toBeGreaterThanOrEqual(30_000);
    // As base64, 3 MB are 4 million characters.
    expect(long - short).toBeGreaterThan(35_000);
  });

  it("without a connection it is told as offline", async () => {
    vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
    expect(await send("gone")(message)).toBe("offline");
  });

  it("a connection lost on the way is not told as if nothing was sent", async () => {
    const onLine = vi.spyOn(navigator, "onLine", "get").mockReturnValue(true);
    const outcome = send("gone")(message);
    onLine.mockReturnValue(false);
    expect(await outcome).toBe("unreachable");
    expect(FAILURES.unreachable).toContain("may not have arrived");
  });
});
