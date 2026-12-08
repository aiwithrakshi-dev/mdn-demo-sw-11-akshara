import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const CLIENT_SRC = path.join(ROOT, "client", "src");

const ALLOWED_LITERAL_FILES = new Set([
  "styles/tokens.css",
  "index.css",
  "components/kid/illustrations.tsx",
  "components/kid/Gini.tsx",
  "components/three/LettersIntoWords.tsx",
  "pages/DesignSystemPage.tsx",
]);

const violations = [];

function walk(dir) {
  if (!fs.existsSync(dir)) return;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === "ui" || entry.name === "node_modules") continue;
      walk(full);
    } else if (/\.(ts|tsx|css)$/.test(entry.name)) {
      const rel = path.relative(CLIENT_SRC, full).replace(/\\/g, "/");
      const content = fs.readFileSync(full, "utf8");

      if (!ALLOWED_LITERAL_FILES.has(rel)) {
        // Check hex colour literals outside allowed token/illustration/3D files
        const hexMatches = content.match(/#[0-9a-fA-F]{3,8}\b/g);
        if (hexMatches) {
          violations.push(`${rel}: raw hex literal(s) found (${hexMatches.slice(0, 3).join(", ")}) — use CSS variables from tokens.css`);
        }
        // Check rgb()/hsl() literals
        if (/\b(?:rgba?|hsla?)\s*\(/.test(content)) {
          violations.push(`${rel}: raw rgb()/hsl() literal found — use CSS variables from tokens.css`);
        }
        // Check forbidden purple / glassmorphism / gradient patterns
        if (/backdrop-blur|bg-gradient-to|from-purple|text-purple|bg-purple/i.test(content)) {
          violations.push(`${rel}: forbidden gradient, glassmorphism, or purple class detected`);
        }
      }

      // Check child mode never imports 3D scene
      if ((rel.startsWith("components/kid/") || rel.startsWith("pages/play/")) && /LettersIntoWords|@react-three/.test(content)) {
        violations.push(`${rel}: 3D scene must NEVER be imported in child mode`);
      }

      // Check child mode never uses red (--alert)
      if ((rel.startsWith("components/kid/") || rel.startsWith("pages/play/")) && /--alert|text-alert|bg-alert/.test(content)) {
        violations.push(`${rel}: children must NEVER see --alert / red marks`);
      }
    }
  }
}

walk(CLIENT_SRC);

if (violations.length > 0) {
  console.error("Design lint failed with", violations.length, "violation(s):");
  for (const v of violations) console.error("  -", v);
  process.exit(1);
}

console.log("[lint:design] Passed — 0 design token or child-safety violations.");
