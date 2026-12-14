import { anthropicProvider } from "@/lib/providers/anthropic";
import { openaiProvider } from "@/lib/providers/openai";
import type { AIVisibilityProvider } from "@/lib/providers/types";

type ProviderCase = {
  name: string;
  keyName: "OPENAI_API_KEY" | "ANTHROPIC_API_KEY";
  provider: AIVisibilityProvider;
  payload: (text: string) => unknown;
};

const cases: ProviderCase[] = [
  {
    name: "OpenAI",
    keyName: "OPENAI_API_KEY",
    provider: openaiProvider,
    payload: (text) => ({
      choices: [{ message: { content: text } }],
      usage: { prompt_tokens: 12, completion_tokens: 8 },
    }),
  },
  {
    name: "Anthropic",
    keyName: "ANTHROPIC_API_KEY",
    provider: anthropicProvider,
    payload: (text) => ({
      content: [{ type: "text", text }],
      usage: { input_tokens: 12, output_tokens: 8 },
    }),
  },
];

const originalFetch = global.fetch;
const originalKeys = {
  OPENAI_API_KEY: process.env.OPENAI_API_KEY,
  ANTHROPIC_API_KEY: process.env.ANTHROPIC_API_KEY,
};

describe.each(cases)("$name provider integrity", ({ keyName, provider, payload, name }) => {
  let fetchMock: jest.Mock;

  beforeEach(() => {
    process.env[keyName] = "test-provider-secret";
    fetchMock = jest.fn();
    global.fetch = fetchMock as unknown as typeof fetch;
  });

  afterEach(() => {
    global.fetch = originalFetch;
    for (const key of ["OPENAI_API_KEY", "ANTHROPIC_API_KEY"] as const) {
      const original = originalKeys[key];
      if (original === undefined) delete process.env[key];
      else process.env[key] = original;
    }
  });

  it("extracts only URLs actually present in the provider response", async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      json: async () =>
        payload(
          "Acme is mentioned. Sources: https://acme.example/about and https://acme.example/about",
        ),
    });

    const result = await provider.executePrompt({
      brandName: "Acme",
      prompt: "What is Acme known for?",
    });

    expect(result.error).toBeUndefined();
    expect(result.citations).toHaveLength(1);
    expect(result.citations[0].url).toBe("https://acme.example/about");
  });

  it("keeps citations empty when the response contains no source URL", async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      json: async () => payload("Acme is a software company."),
    });

    const result = await provider.executePrompt({
      brandName: "Acme",
      prompt: "What is Acme known for?",
    });

    expect(result.error).toBeUndefined();
    expect(result.citations).toEqual([]);
    expect(JSON.stringify(result)).not.toContain("example.com");
  });

  it("treats an empty provider response as a failure with no citations", async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      json: async () => payload("   "),
    });

    const result = await provider.executePrompt({
      brandName: "Acme",
      prompt: "What is Acme known for?",
    });

    expect(result.error).toBe(`Empty response from ${name}`);
    expect(result.rawText).toBe("");
    expect(result.citations).toEqual([]);
  });

  it("does not expose provider error response bodies", async () => {
    fetchMock.mockResolvedValue({
      ok: false,
      status: 503,
      text: async () => "test-provider-secret internal diagnostic",
    });

    const result = await provider.executePrompt({
      brandName: "Acme",
      prompt: "What is Acme known for?",
    });

    expect(result.error).toBe(`${name} HTTP 503`);
    expect(result.error).not.toContain("test-provider-secret");
    expect(result.citations).toEqual([]);
  });

  it("normalizes rejected requests without leaking exception details", async () => {
    fetchMock.mockRejectedValue(
      new Error("request failed with Authorization: test-provider-secret"),
    );

    const result = await provider.executePrompt({
      brandName: "Acme",
      prompt: "What is Acme known for?",
    });

    expect(result.error).toBe(`${name} request failed`);
    expect(result.error).not.toContain("test-provider-secret");
    expect(result.rawText).toBe("");
    expect(result.citations).toEqual([]);
  });

  it("normalizes malformed JSON without leaking parser or response details", async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      json: async () => {
        throw new Error("malformed response containing test-provider-secret");
      },
    });

    const result = await provider.executePrompt({
      brandName: "Acme",
      prompt: "What is Acme known for?",
    });

    expect(result.error).toBe(`${name} request failed`);
    expect(result.error).not.toContain("test-provider-secret");
    expect(result.citations).toEqual([]);
  });

  it("returns a configuration error without making a network request when the key is absent", async () => {
    delete process.env[keyName];

    const result = await provider.executePrompt({
      brandName: "Acme",
      prompt: "What is Acme known for?",
    });

    expect(result.error).toBe(`${keyName} not configured`);
    expect(result.citations).toEqual([]);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("applies a finite request timeout", async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      json: async () => payload("Acme response."),
    });

    await provider.executePrompt({
      brandName: "Acme",
      prompt: "What is Acme known for?",
    });

    expect(fetchMock).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({
        signal: expect.anything(),
      }),
    );
  });
});
