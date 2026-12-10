import { afterEach, expect, it, vi } from "vitest";
vi.mock("../apps/chrome-extension/src/lib/settings", () => ({
  loadSettings: async () => ({ providerBaseUrls: {} }),
}));
const readCaptions = vi.hoisted(() => vi.fn());
vi.mock("../apps/chrome-extension/src/entrypoints/background/youtube-transcript", () => ({
  extractYouTubeTranscriptInTab: readCaptions,
}));
afterEach(() => vi.unstubAllGlobals());

it("cancels the previous video's pending model request on navigation", async () => {
  const button = { disabled: false, onclick: async () => {} };
  const transcript = { ...button };
  const output = Object.assign(new EventTarget(), { textContent: "" });
  let video = "first";
  const url = () => "https://www.youtube.com/watch?v=" + video;
  let activate!: () => Promise<void>;
  vi.stubGlobal("document", {
    querySelector: (selector: string) =>
      selector === "#fullTranscript" ? button : selector === "#rawTranscript" ? transcript : output,
    body: { classList: { toggle() {} } },
  });
  vi.stubGlobal("chrome", {
    tabs: {
      query: async () => [{ id: 1, url: url() }],
      onActivated: {
        addListener: (fn: typeof activate) => {
          activate = fn;
        },
      },
      onUpdated: { addListener() {} },
    },
  });
  readCaptions.mockResolvedValue({ ok: true, url: url(), transcriptTimedText: "[0:01] first" });
  const fetch = vi.fn(
    (_url, { signal }) =>
      new Promise((_resolve, reject) =>
        signal.addEventListener("abort", () => reject(signal.reason)),
      ),
  );
  vi.stubGlobal("fetch", fetch);
  await import("../apps/chrome-extension/src/entrypoints/sidepanel/full-transcript.js");
  await transcript.onclick();
  expect(output.textContent).toBe("[0:01] first");
  expect(fetch).not.toHaveBeenCalled();
  const previous = button.onclick();
  await vi.waitFor(() => expect(fetch).toHaveBeenCalledTimes(1));
  video = "second";
  await activate();
  await previous;
  expect(output.textContent).toBe("");
  expect(button.disabled).toBe(false);
  expect(fetch).toHaveBeenCalledTimes(1);
  fetch.mockImplementation(async () => ({
    ok: true,
    json: async () => ({
      choices: [{ message: { content: "繁中重點" } }],
      usage: { prompt_tokens: 10 },
    }),
  }));
  readCaptions.mockResolvedValue({ ok: true, url: url(), transcriptTimedText: "[0:01] second" });
  await button.onclick();
  const saved = output.textContent;
  expect(saved).toContain("繁中重點");
  video = "third";
  await activate();
  video = "second";
  await activate();
  expect(output.textContent).toBe(saved);
  output.dispatchEvent(new Event("clear-local-summary"));
  expect(output.textContent).toBe("");
  video = "third";
  await activate();
  video = "second";
  await activate();
  expect(output.textContent).toBe("");
});
