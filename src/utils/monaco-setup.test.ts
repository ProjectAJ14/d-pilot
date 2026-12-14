// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const defineTheme = vi.fn();
const loaderConfig = vi.fn();
const readGround = vi.fn();
const remeasureFonts = vi.fn();

vi.mock("monaco-editor", () => ({ editor: { defineTheme, remeasureFonts } }));
vi.mock("@monaco-editor/react", () => ({
  loader: { config: (...a: unknown[]) => loaderConfig(...a) },
}));
vi.mock("monaco-editor/esm/vs/editor/editor.worker?worker", () => ({
  default: class {
    kind = "editor";
  },
}));
vi.mock("monaco-editor/esm/vs/language/typescript/ts.worker?worker", () => ({
  default: class {
    kind = "ts";
  },
}));
vi.mock("monaco-editor/esm/vs/language/json/json.worker?worker", () => ({
  default: class {
    kind = "json";
  },
}));
vi.mock("./theme-tokens", async (orig) => ({
  ...(await orig<typeof import("./theme-tokens")>()),
  readGround: (...a: unknown[]) => readGround(...a),
}));

const palette = (ground: string, names: readonly string[]) =>
  Object.fromEntries(
    names.map((n) => [n, ground === "dark" ? "#111111" : "#eeeeee"]),
  );

beforeEach(() => {
  vi.resetModules();
  defineTheme.mockReset();
  loaderConfig.mockReset();
  readGround.mockReset();
  remeasureFonts.mockReset();
});

afterEach(() => vi.restoreAllMocks());

describe("monaco-setup", () => {
  it("defines both themes from the design tokens and wires the loader", async () => {
    readGround.mockImplementation(palette);
    await import("./monaco-setup");

    expect(defineTheme).toHaveBeenCalledTimes(2);
    const [lightName, light] = defineTheme.mock.calls[0];
    const [darkName, dark] = defineTheme.mock.calls[1];
    expect(lightName).toBe("d-pilot-light");
    expect(light.base).toBe("vs");
    expect(light.colors["editor.background"]).toBe("#eeeeee");
    expect(darkName).toBe("d-pilot-dark");
    expect(dark.base).toBe("vs-dark");
    expect(dark.colors["editor.selectionBackground"]).toBe("#1111112e");
    expect(dark.rules[0]).toEqual({
      token: "keyword",
      foreground: "111111",
      fontStyle: "bold",
    });
    expect(loaderConfig).toHaveBeenCalledWith({
      monaco: expect.objectContaining({
        editor: { defineTheme, remeasureFonts },
      }),
    });
  });

  it("picks a language worker by label", async () => {
    readGround.mockImplementation(palette);
    await import("./monaco-setup");
    const env = self.MonacoEnvironment!;
    const kind = (label: string) =>
      (env.getWorker!("id", label) as unknown as { kind: string }).kind;
    expect(kind("typescript")).toBe("ts");
    expect(kind("javascript")).toBe("ts");
    expect(kind("json")).toBe("json");
    expect(kind("sql")).toBe("editor");
  });

  it("falls back to the stock theme when tokens are unresolved", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    readGround.mockImplementation((ground: string, names: string[]) => ({
      ...palette(ground, names),
      "--info": "",
    }));
    await import("./monaco-setup");
    expect(defineTheme).toHaveBeenCalledWith("d-pilot-light", {
      base: "vs",
      inherit: true,
      rules: [],
      colors: {},
    });
    expect(warn).toHaveBeenCalledTimes(2);
    expect(warn.mock.calls[0][0]).toContain("--info");
  });

  describe("font re-measure", () => {
    const original = Object.getOwnPropertyDescriptor(document, "fonts");

    // jsdom has no FontFaceSet, so each test installs the one it needs.
    const installFonts = (load: () => Promise<unknown>) => {
      const fonts = { addEventListener: vi.fn(), load: vi.fn(load) };
      Object.defineProperty(document, "fonts", {
        configurable: true,
        value: fonts,
      });
      return fonts;
    };

    afterEach(() => {
      if (original) Object.defineProperty(document, "fonts", original);
      else delete (document as { fonts?: unknown }).fonts;
      document.documentElement.style.removeProperty("--font-mono");
    });

    it("loads the mono face at the editor size, then re-measures", async () => {
      readGround.mockImplementation(palette);
      document.documentElement.style.setProperty(
        "--font-mono",
        '"JetBrains Mono", monospace',
      );
      const fonts = installFonts(() => Promise.resolve([]));
      await import("./monaco-setup");

      expect(fonts.load).toHaveBeenCalledWith(
        '13px "JetBrains Mono", monospace',
      );
      await vi.waitFor(() => expect(remeasureFonts).toHaveBeenCalledTimes(1));
    });

    it("re-measures when a face finishes loading later", async () => {
      readGround.mockImplementation(palette);
      const fonts = installFonts(() => new Promise(() => {}));
      await import("./monaco-setup");

      expect(fonts.load).toHaveBeenCalledWith("13px monospace");
      expect(fonts.addEventListener).toHaveBeenCalledWith(
        "loadingdone",
        expect.any(Function),
      );
      expect(remeasureFonts).not.toHaveBeenCalled();
      fonts.addEventListener.mock.calls[0][1]();
      expect(remeasureFonts).toHaveBeenCalledTimes(1);
    });

    it("still re-measures when the face fails to load", async () => {
      readGround.mockImplementation(palette);
      installFonts(() => Promise.reject(new Error("404")));
      await import("./monaco-setup");

      await vi.waitFor(() => expect(remeasureFonts).toHaveBeenCalledTimes(1));
    });

    it("does nothing in a browser without the Font Loading API", async () => {
      readGround.mockImplementation(palette);
      Object.defineProperty(document, "fonts", {
        configurable: true,
        value: undefined,
      });
      await import("./monaco-setup");

      expect(remeasureFonts).not.toHaveBeenCalled();
    });
  });
});
