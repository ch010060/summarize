import { describe, expect, it } from "vitest";
import {
  resolveCapabilityExecution,
  resolveCapabilityModel,
  resolveSummaryExecution,
} from "../apps/chrome-extension/src/lib/model-routing.js";
import { defaultSettings } from "../apps/chrome-extension/src/lib/settings.js";

const autoSettings = { ...defaultSettings, model: "auto", providerBaseUrls: {} };

describe("chrome model routing", () => {
  it("uses Gemini Nano for Direct Auto without provider credentials", () => {
    expect(resolveSummaryExecution(autoSettings)).toBe("browser");
  });

  it("uses the configured provider for Direct Auto", () => {
    expect(
      resolveSummaryExecution({
        ...autoSettings,
        providerApiKeys: { openai: "key" },
      }),
    ).toBe("direct");
  });

  it("does not use a stored key for an unselected provider", () => {
    expect(
      resolveSummaryExecution({
        ...autoSettings,
        provider: "openai",
        providerApiKeys: { anthropic: "key" },
      }),
    ).toBe("browser");
  });

  it("keeps explicit Gemini Nano local in Daemon mode", () => {
    expect(
      resolveSummaryExecution({
        ...autoSettings,
        summaryRuntime: "daemon",
        model: "browser/gemini-nano",
      }),
    ).toBe("browser");
  });

  it("routes summary-only Nano capabilities through the selected connection", () => {
    expect(resolveCapabilityExecution(autoSettings)).toBe("unavailable");
    expect(
      resolveCapabilityExecution({
        ...autoSettings,
        provider: "anthropic",
        providerApiKeys: { anthropic: "key" },
      }),
    ).toBe("direct");
    expect(
      resolveCapabilityExecution({
        ...autoSettings,
        summaryRuntime: "daemon",
      }),
    ).toBe("daemon");
    expect(resolveCapabilityModel("browser/gemini-nano")).toBe("auto");
  });

  it("uses credentials for an explicit provider-prefixed capability model", () => {
    expect(
      resolveCapabilityExecution({
        ...autoSettings,
        provider: "openai",
        model: "anthropic/claude-sonnet-4-5",
        providerApiKeys: { anthropic: "key" },
      }),
    ).toBe("direct");
  });
});
