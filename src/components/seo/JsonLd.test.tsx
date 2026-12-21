import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { JsonLd, serializeJsonLd } from "./JsonLd";

describe("JsonLd", () => {
  it("renderiza un script application/ld+json con los datos estructurados", () => {
    const { container } = render(
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "WebSite",
          name: "tuapellido.fun",
        }}
      />
    );

    const script = container.querySelector('script[type="application/ld+json"]');
    expect(script).not.toBeNull();
    expect(JSON.parse(script?.textContent ?? "")).toMatchObject({
      "@type": "WebSite",
      name: "tuapellido.fun",
    });
  });

  it("escapa '<' para que un valor no pueda cerrar el script", () => {
    const malicious = "</script><b>x";
    const { container } = render(<JsonLd data={{ name: malicious }} />);

    const script = container.querySelector("script");
    expect(script?.textContent).not.toContain("</script>");
    expect(JSON.parse(script?.textContent ?? "").name).toBe(malicious);
  });

  it("serializeJsonLd produce JSON válido sin '<' crudo", () => {
    const serialized = serializeJsonLd([{ "@type": "Thing", name: "<tag>" }]);
    expect(serialized).not.toContain("<");
    expect(JSON.parse(serialized)[0].name).toBe("<tag>");
  });
});
