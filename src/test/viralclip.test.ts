import { describe, expect, it } from "vitest";

import { isValidVideoUrl } from "@/lib/video-url";
import { getPlanPrice } from "@/lib/viralclip-pricing";

describe("ViralClip demo input rules", () => {
  it("accepts a secure YouTube link", () => {
    expect(isValidVideoUrl("https://youtu.be/dQw4w9WgXcQ")).toBe(true);
  });

  it("rejects malformed or non-web video links", () => {
    expect(isValidVideoUrl("not a url")).toBe(false);
    expect(isValidVideoUrl("javascript:alert(1)")).toBe(false);
  });

  it("shows the supplied monthly plan prices", () => {
    expect(getPlanPrice(19, "monthly")).toBe(19);
    expect(getPlanPrice(49, "monthly")).toBe(49);
  });

  it("calculates yearly billing from the supplied monthly prices", () => {
    expect(getPlanPrice(19, "yearly")).toBe(228);
    expect(getPlanPrice(49, "yearly")).toBe(588);
  });
});