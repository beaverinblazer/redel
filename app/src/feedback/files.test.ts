import { describe, expect, it } from "vitest";
import { ACCEPTED, check } from "./files.ts";
import { PDF, PHOTO, PHOTO_CLEANED, fileOf } from "./samples.ts";

const MB = 1024 * 1024;
const what = async (file: File) => {
  const checked = await check(file);
  return "refused" in checked
    ? checked.refused
    : `${checked.sendable.content.type} .${checked.sendable.ending}`;
};
const box = (name: string) => `\0\0\0\x20${name}`;

describe("a file that goes with a message", () => {
  it("is one of the eight kinds that the service takes, by what is in it", async () => {
    const gif = `GIF89a\x01\0\x01\0\0\0\0;`;
    const png = `\x89PNG\r\n\x1a\n\0\0\0\0IEND1234`;
    const webp = `RIFF\x04\0\0\0WEBP`;
    expect(await what(fileOf("a", PHOTO))).toBe("image/jpeg .jpg");
    expect(await what(fileOf("a", png))).toBe("image/png .png");
    expect(await what(fileOf("a", gif))).toBe("image/gif .gif");
    expect(await what(fileOf("a", webp))).toBe("image/webp .webp");
    expect(await what(fileOf("a", PDF))).toBe("application/pdf .pdf");
    expect(await what(fileOf("a", box("ftypisom")))).toBe("video/mp4 .mp4");
    expect(await what(fileOf("a", box("ftypqt  ")))).toBe("video/quicktime .mov");
    expect(await what(fileOf("a", "\x1a\x45\xdf\xa3\x42\x82\x84webm"))).toBe("video/webm .webm");
    expect(ACCEPTED.split(",")).toHaveLength(8);
  });

  it("is judged by its bytes, not by its name or what the browser says", async () => {
    expect(await what(fileOf("a.png", PHOTO, "image/png"))).toBe("image/jpeg .jpg");
    expect(await what(fileOf("a.png", '<svg onload="x()"/>', "image/png"))).toBe("type");
    // A HEIC photo and an audio file are made of the same boxes as a video.
    expect(await what(fileOf("a.mp4", box("ftypheic"), "video/mp4"))).toBe("type");
    expect(await what(fileOf("a.mp4", box("ftypM4A "), "video/mp4"))).toBe("type");
    expect(await what(fileOf("a.mkv", "\x1a\x45\xdf\xa3matroska", "video/webm"))).toBe("type");
  });

  it("may have 5 MB and no byte more, and not none", async () => {
    const pdf = (size: number) => fileOf("a.pdf", PDF.padEnd(size, " "));
    expect(await what(pdf(5 * MB))).toBe("application/pdf .pdf");
    expect(await what(pdf(5 * MB + 1))).toBe("large");
    expect(await what(pdf(0).slice(0, 0) as File)).toBe("empty");
  });

  it("that is damaged or can’t be read is refused", async () => {
    expect(await what(fileOf("a.jpg", PHOTO.slice(0, 8)))).toBe("damaged");
    const gone = fileOf("a.jpg", PHOTO);
    gone.arrayBuffer = () => Promise.reject(new Error("moved"));
    expect(await what(gone)).toBe("damaged");
  });

  it("loses what is not picture when it is one, and is told apart when it goes out as it was", async () => {
    const [photo, pdf] = await Promise.all([
      check(fileOf("a.jpg", PHOTO)),
      check(fileOf("a.pdf", PDF)),
    ]);
    if ("refused" in photo || "refused" in pdf) throw new Error("refused");
    expect(photo.isAsItWas).toBe(false);
    expect(await photo.sendable.content.arrayBuffer()).toEqual(
      await fileOf("", PHOTO_CLEANED).arrayBuffer(),
    );
    expect(pdf.isAsItWas).toBe(true);
    expect(await pdf.sendable.content.text()).toBe(PDF);
  });
});
