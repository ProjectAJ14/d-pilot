import * as monaco from "monaco-editor";
import { loader } from "@monaco-editor/react";
import editorWorker from "monaco-editor/esm/vs/editor/editor.worker?worker";
import tsWorker from "monaco-editor/esm/vs/language/typescript/ts.worker?worker";
import jsonWorker from "monaco-editor/esm/vs/language/json/json.worker?worker";
import { readGround, bare, withAlpha, type Ground } from "./theme-tokens";
import { baseSqlEditorOptions } from "./monaco-editor-options";

/**
 * Point @monaco-editor/react at the *bundled* Monaco instead of its default
 * jsdelivr CDN build.
 *
 * Two reasons this matters:
 *  1. `monaco-vim` imports `monaco-editor/esm/...` at runtime. With the CDN
 *     default the app would end up with TWO Monaco instances — vim's bundled
 *     copy and the CDN copy the user actually types in — so commands vim
 *     constructs (notably ShiftCommand, behind the `>>` / `<<` operators) would
 *     be executed against a foreign instance.
 *  2. The editor no longer needs to reach the public internet at load time,
 *     which matters for restricted/air-gapped deployments.
 *
 * Must be imported before the first <Editor> renders.
 */

declare global {
  var MonacoEnvironment: monaco.Environment | undefined;
}

/**
 * Editor themes.
 *
 * Monaco does not read CSS variables — it parses these colours once, at
 * `defineTheme()` time — so it is the one surface in the app that needs the
 * design system's values as literals. Rather than keep a copy of the palette
 * here (which is what used to drift), read the resolved values back out of
 * `styles/tokens.css` through a probe element. Both grounds are defined up
 * front, so flipping the colour scheme just switches which theme name the
 * editors ask for; nothing is redefined.
 *
 * This means `styles/global.css` must already be in the document when this
 * module is evaluated — see the import order in `main.tsx`.
 *
 * `editor.background` deliberately uses --surface (the raised panel), not --bg,
 * because the editor sits on a panel.
 */
const THEME_TOKENS = [
  "--surface",
  "--surface2",
  "--surface3",
  "--text",
  "--muted",
  "--muted2",
  "--border",
  "--border2",
  "--accent-text",
  "--success",
  "--type-special",
  "--info",
] as const;

function defineEditorTheme(name: string, ground: Ground) {
  const t = readGround(ground, THEME_TOKENS);
  const base = ground === "dark" ? "vs-dark" : "vs";

  // If the stylesheet somehow is not in the document yet, every token resolves
  // to "" and Monaco would choke parsing the colours — taking the whole app
  // down at import time over a styling detail. Fall back to its stock theme
  // instead: the wrong palette in the editor beats a blank screen.
  const missing = THEME_TOKENS.filter((name) => !t[name]);
  if (missing.length > 0) {
    console.warn(
      `[d-pilot] editor theme "${name}" fell back to Monaco's stock ${base}: ` +
        `design tokens unresolved (${missing.join(", ")}). ` +
        `styles/global.css must be imported before utils/monaco-setup.`,
    );
    monaco.editor.defineTheme(name, {
      base,
      inherit: true,
      rules: [],
      colors: {},
    });
    return;
  }

  monaco.editor.defineTheme(name, {
    base,
    inherit: true,
    rules: [
      {
        token: "keyword",
        foreground: bare(t["--accent-text"]),
        fontStyle: "bold",
      },
      { token: "string", foreground: bare(t["--success"]) },
      { token: "number", foreground: bare(t["--type-special"]) },
      { token: "comment", foreground: bare(t["--muted"]), fontStyle: "italic" },
      { token: "operator", foreground: bare(t["--muted2"]) },
      // Monaco's built-in SQL theme styles `operator.sql` and `delimiter`
      // itself, and `inherit: true` means those beat the generic `operator`
      // rule above — which left `*` and `.` at Monaco's own slate grey
      // (2.84:1 on the ink panel). Naming them explicitly takes them back.
      { token: "operator.sql", foreground: bare(t["--muted2"]) },
      { token: "delimiter", foreground: bare(t["--muted2"]) },
      { token: "predefined", foreground: bare(t["--info"]) },
    ],
    colors: {
      "editor.background": t["--surface"],
      "editor.foreground": t["--text"],
      "editorLineNumber.foreground": t["--border2"],
      "editorLineNumber.activeForeground": t["--accent-text"],
      "editorGutter.background": t["--surface"],
      "editor.lineHighlightBackground": t["--surface2"],
      "editor.selectionBackground": withAlpha(t["--accent-text"], 0.18),
      "editorCursor.foreground": t["--accent-text"],
      "editorIndentGuide.background1": t["--border"],
      // Monaco paints its own placeholder overlay and its own inline
      // suggestion; neither inherits from `editor.foreground`, so without
      // these two they keep Monaco's stock grey on our ground.
      "editor.placeholder.foreground": t["--muted"],
      "editorGhostText.foreground": t["--muted"],
      "editorWidget.background": t["--surface"],
      "editorWidget.border": t["--border"],
      "editorSuggestWidget.background": t["--surface"],
      "editorSuggestWidget.border": t["--border"],
      "editorSuggestWidget.selectedBackground": t["--surface3"],
    },
  });
}

defineEditorTheme("d-pilot-light", "light");
defineEditorTheme("d-pilot-dark", "dark");

// Language services run in web workers. Beyond the core, `typescript`/
// `javascript` is needed (the Mongo shell editor uses the JS grammar, and its
// "Format" button routes through the TS worker) and `json` (MongoDB and
// Elasticsearch object definitions) — SQL and plaintext need no language
// worker of their own.
self.MonacoEnvironment = {
  getWorker(_workerId: string, label: string) {
    if (label === "typescript" || label === "javascript") return new tsWorker();
    if (label === "json") return new jsonWorker();
    return new editorWorker();
  },
};

loader.config({ monaco });

/**
 * Re-measure the editor font once the self-hosted webfont is actually in.
 *
 * Monaco measures character widths once, the first time an editor mounts, and
 * places the cursor and selections from those numbers. `--font-mono`'s face is
 * served with `font-display: swap` (styles/fonts.css), so on a deployment where
 * the woff2 takes a moment Monaco measures the fallback (Consolas on Windows),
 * the glyphs then swap to the wider JetBrains Mono, and the cursor drifts left
 * of the text — further the longer the line, and on every reload, because the
 * browser only fetches a face once something asks for it. Locally the file
 * arrives before the editor mounts, so it never reproduces there.
 *
 * `fonts.load()` asks for the face up front instead of waiting for text to use
 * it, and `loadingdone` catches any face that lands later. Either way the stale
 * measurements are dropped. A failed load re-measures too: it is harmless, and
 * the fallback is then what is on screen.
 */
if (document.fonts) {
  const remeasure = () => monaco.editor.remeasureFonts();
  const mono = getComputedStyle(document.documentElement)
    .getPropertyValue("--font-mono")
    .trim();
  document.fonts.addEventListener("loadingdone", remeasure);
  void document.fonts
    .load(`${baseSqlEditorOptions.fontSize}px ${mono || "monospace"}`)
    .then(remeasure, remeasure);
}
