import { describe, expect, it } from "vitest";
import { resolveApiBase } from "../lib/api";

describe("resolveApiBase", () => {
  it("uses relative same-origin empty base in production by default", () => {
    expect(resolveApiBase({ PROD: true })).toBe("");
    expect(
      resolveApiBase({ PROD: true, VITE_API_URL: "http://127.0.0.1:8000" })
    ).toBe("");
    expect(resolveApiBase({ PROD: true, VITE_API_BASE_URL: "/api/" })).toBe(
      ""
    );
  });

  it("uses explicit external origin in production when configured", () => {
    expect(
      resolveApiBase({
        PROD: true,
        VITE_API_BASE_URL: "https://api.stagepass.example/",
      })
    ).toBe("https://api.stagepass.example");
  });

  it("uses VITE_API_URL or VITE_API_BASE_URL in local development", () => {
    expect(
      resolveApiBase({ PROD: false, VITE_API_URL: "http://127.0.0.1:8000/" })
    ).toBe("http://127.0.0.1:8000");
    expect(
      resolveApiBase({
        PROD: false,
        VITE_API_BASE_URL: "http://localhost:8000",
      })
    ).toBe("http://localhost:8000");
    expect(resolveApiBase({ PROD: false })).toBe("http://127.0.0.1:8000");
  });
});
