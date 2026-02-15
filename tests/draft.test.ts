import { describe, expect, it } from "vitest";
import { createIncidentDraft, toMarkdown } from "../src/draft.js";

describe("createIncidentDraft", () => {
  it("derives severity, timeline ordering, and markdown", () => {
    const draft = createIncidentDraft({
      title: "Checkout outage",
      events: [
        {
          at: "2026-02-14T10:10:00Z",
          source: "log",
          level: "error",
          message: "payment API timeout in eu-west",
          service: "checkout"
        },
        {
          at: "2026-02-14T10:05:00Z",
          source: "deploy",
          level: "info",
          message: "release 2026.02.14.1 rolled out",
          service: "checkout"
        }
      ]
    });

    expect(draft.severity).toBe("sev3");
    expect(draft.timeline[0]?.at).toBe("2026-02-14T10:05:00Z");
    expect(draft.impact).toContain("Payment processing instability");

    const md = toMarkdown(draft);
    expect(md).toContain("# Checkout outage");
    expect(md).toContain("## Timeline");
  });
});
