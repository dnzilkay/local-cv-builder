import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { AtomView } from "@/components/preview/AtomView";
import { createSampleDocument } from "@/lib/defaults";

describe("AtomView links", () => {
  it("makes a timeline title clickable without displaying its URL", () => {
    const document = createSampleDocument("tr");
    const item = {
      id: "project",
      title: "Eczanem Yanımda",
      organization: "App Store",
      location: "",
      startDate: "2026",
      endDate: "",
      url: "apps.apple.com/app/id6759851143",
      description: "",
      highlights: [],
    };

    const html = renderToStaticMarkup(
      createElement(AtomView, { render: { type: "timelineHead", item }, document }),
    );

    expect(html).toContain(
      '<a href="https://apps.apple.com/app/id6759851143">Eczanem Yanımda</a>',
    );
    expect(html).not.toContain(">apps.apple.com/app/id6759851143<");
  });

  it("makes a pair name clickable without displaying its URL", () => {
    const document = createSampleDocument("tr");
    const pair = {
      id: "certificate",
      name: "Sertifika adı",
      detail: "Kurum",
      meta: "2026",
      url: "example.com/certificate",
    };

    const html = renderToStaticMarkup(
      createElement(AtomView, { render: { type: "pair", pair }, document }),
    );

    expect(html).toContain('<a href="https://example.com/certificate">Sertifika adı</a>');
    expect(html).not.toContain(">example.com/certificate<");
  });
});
