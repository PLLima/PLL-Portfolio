import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const ROOT_DIR = process.cwd();
const DEFAULT_DIST_DIR = path.join(ROOT_DIR, 'dist');
const REQUIRED_SECTION_IDS = [
  'about',
  'skills',
  'experience',
  'education',
  'projects',
  'contact',
];

const STATIC_IMPORT_PATTERNS = [
  // import{a as b}from"./chunk.js" | import*as x from"./chunk.js" | import x from"./chunk.js"
  /(?:^|[;}\n])\s*import(?:\s+|\s*(?=[{*]))[^(;'"\n]+?\s*from\s*['"]\.\/([^'"]+\.js)['"]/g,
  // import"./chunk.js" (bare side-effect static import; excludes dynamic import("./chunk.js"))
  /(?:^|[;}\n])\s*import\s*['"]\.\/([^'"]+\.js)['"]/g,
  // export{a}from"./chunk.js" | export*from"./chunk.js"
  /(?:^|[;}\n])\s*export(?:\s+|\s*(?=[{*]))[^(;'"\n]+?\s*from\s*['"]\.\/([^'"]+\.js)['"]/g,
];

/**
 * Extracts static relative JS chunk imports from emitted Rollup ESM code.
 * Ignores dynamic `import("./...")` calls because they do not participate in
 * synchronous module-graph initialization.
 */
export function extractStaticChunkImports(source) {
  const imports = new Set();
  for (const pattern of STATIC_IMPORT_PATTERNS) {
    pattern.lastIndex = 0;
    let match;
    while ((match = pattern.exec(source)) !== null) {
      imports.add(match[1]);
    }
  }
  return Array.from(imports).sort();
}

/**
 * Finds all directed cycles in a chunk adjacency map (`chunkName -> string[]`).
 * Returns canonical cycle paths like `["a.js", "b.js", "a.js"]`.
 */
export function findImportCycles(graph) {
  const WHITE = 0;
  const GRAY = 1;
  const BLACK = 2;

  const color = new Map();
  const stack = [];
  const cycles = [];
  const seenKeys = new Set();

  const nodes = Array.from(graph.keys()).sort();
  for (const node of nodes) {
    color.set(node, WHITE);
  }

  function canonicalizeCycle(cycleNodes) {
    let minIdx = 0;
    for (let i = 1; i < cycleNodes.length; i++) {
      if (cycleNodes[i] < cycleNodes[minIdx]) {
        minIdx = i;
      }
    }
    const rotated = [...cycleNodes.slice(minIdx), ...cycleNodes.slice(0, minIdx)];
    return [...rotated, rotated[0]];
  }

  function dfs(node) {
    color.set(node, GRAY);
    stack.push(node);

    const neighbors = graph.get(node) || [];
    for (const next of neighbors) {
      if (!graph.has(next)) continue;

      const nextColor = color.get(next);
      if (nextColor === GRAY) {
        const cycleStart = stack.indexOf(next);
        const rawCycle = stack.slice(cycleStart);
        const canonical = canonicalizeCycle(rawCycle);
        const key = canonical.join(' -> ');
        if (!seenKeys.has(key)) {
          seenKeys.add(key);
          cycles.push(canonical);
        }
      } else if (nextColor === WHITE) {
        dfs(next);
      }
    }

    stack.pop();
    color.set(node, BLACK);
  }

  for (const node of nodes) {
    if (color.get(node) === WHITE) {
      dfs(node);
    }
  }

  return cycles;
}

/**
 * Inspects a Vite/Rollup `dist/` directory for:
 * 1. Valid `index.html` referencing existing built JS assets.
 * 2. Valid static chunk imports (zero dangling `./*.js` edges).
 * 3. Zero circular static imports across emitted chunks.
 */
export function verifyDistBundle(distDir = DEFAULT_DIST_DIR) {
  const errors = [];
  const indexHtmlPath = path.join(distDir, 'index.html');
  const assetsDir = path.join(distDir, 'assets');

  if (!fs.existsSync(indexHtmlPath)) {
    errors.push(`Missing built entrypoint: ${indexHtmlPath}`);
    return { ok: false, entryScripts: [], chunkCount: 0, edgeCount: 0, cycles: [], errors };
  }

  if (!fs.existsSync(assetsDir)) {
    errors.push(`Missing built assets directory: ${assetsDir}`);
    return { ok: false, entryScripts: [], chunkCount: 0, edgeCount: 0, cycles: [], errors };
  }

  const indexHtml = fs.readFileSync(indexHtmlPath, 'utf8');
  const entryScripts = Array.from(
    indexHtml.matchAll(/<script[^>]+src=["']\/?(assets\/[^"']+\.js)["']/g),
    (m) => m[1]
  );

  if (entryScripts.length === 0) {
    errors.push('Built index.html does not reference any module script in assets/*.js');
  } else {
    for (const relScript of entryScripts) {
      if (!fs.existsSync(path.join(distDir, relScript))) {
        errors.push(`index.html references missing script: ${relScript}`);
      }
    }
  }

  const jsFiles = fs
    .readdirSync(assetsDir)
    .filter((file) => file.endsWith('.js'))
    .sort();

  const fileSet = new Set(jsFiles);
  const graph = new Map();
  let edgeCount = 0;

  for (const file of jsFiles) {
    const source = fs.readFileSync(path.join(assetsDir, file), 'utf8');
    const imports = extractStaticChunkImports(source);
    graph.set(file, imports);
    edgeCount += imports.length;

    for (const target of imports) {
      if (!fileSet.has(target)) {
        errors.push(`Chunk "${file}" statically imports missing asset "./${target}"`);
      }
    }
  }

  const cycles = findImportCycles(graph);
  for (const cycle of cycles) {
    errors.push(`Circular static chunk import detected: ${cycle.join(' -> ')}`);
  }

  return {
    ok: errors.length === 0,
    entryScripts,
    chunkCount: jsFiles.length,
    edgeCount,
    cycles,
    errors,
  };
}

/**
 * Boots the compiled production ESM bundle inside JSDOM using V8's native ESM
 * module loader to catch boot-time initialization crashes (such as undefined
 * React exports from circular chunks) before deployment.
 */
export async function smokeTestDistBundle(distDir = DEFAULT_DIST_DIR, entryRelPath) {
  const { JSDOM } = await import('jsdom');
  const html = fs.readFileSync(path.join(distDir, 'index.html'), 'utf8');
  const portfolioPath = path.join(distDir, 'data', 'portfolio.json');

  if (!fs.existsSync(portfolioPath)) {
    return {
      ok: false,
      errors: [`Missing static data snapshot: ${portfolioPath}`],
    };
  }

  const portfolioJson = JSON.parse(fs.readFileSync(portfolioPath, 'utf8'));
  const entryPath = path.join(distDir, entryRelPath);

  const dom = new JSDOM(html, { url: 'http://127.0.0.1:4173/' });
  const win = dom.window;

  win.matchMedia = () => ({
    matches: false,
    media: '',
    addEventListener() {},
    removeEventListener() {},
  });
  win.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  win.IntersectionObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  win.scrollTo = () => {};

  const browserGlobals = [
    'window',
    'document',
    'HTMLElement',
    'Element',
    'Node',
    'SVGElement',
    'Event',
    'CustomEvent',
    'KeyboardEvent',
    'StorageEvent',
    'localStorage',
    'sessionStorage',
    'matchMedia',
    'ResizeObserver',
    'IntersectionObserver',
    'requestAnimationFrame',
    'cancelAnimationFrame',
    'getComputedStyle',
    'MutationObserver',
  ];

  for (const key of browserGlobals) {
    Object.defineProperty(globalThis, key, {
      value: win[key],
      configurable: true,
      writable: true,
    });
  }
  Object.defineProperty(globalThis, 'navigator', {
    value: win.navigator,
    configurable: true,
  });

  globalThis.fetch = async (url) => {
    const target = String(url);
    if (target.includes('portfolio.json')) {
      return { ok: true, status: 200, json: async () => portfolioJson };
    }
    if (target.includes('favicon.svg')) {
      return {
        ok: true,
        status: 200,
        text: async () => '<svg><style>.letters path{fill:#000}</style></svg>',
      };
    }
    return { ok: true, status: 200, text: async () => '', json: async () => ({}) };
  };

  const errors = [];
  const origConsoleError = console.error;
  console.error = (...args) => {
    errors.push(args.map(String).join(' '));
    origConsoleError(...args);
  };

  const onWindowError = (event) => {
    errors.push(String(event.error?.stack || event.message || event));
  };
  win.addEventListener('error', onWindowError);

  try {
    await import(pathToFileURL(entryPath).href);

    // Wait up to 2s for React Query to hydrate portfolio.json and mount #hero-heading
    const deadline = Date.now() + 2000;
    while (Date.now() < deadline) {
      if (win.document.getElementById('hero-heading')) {
        break;
      }
      await new Promise((resolve) => setTimeout(resolve, 25));
    }

    const rootHtml = win.document.getElementById('root')?.innerHTML || '';
    const heading = win.document.getElementById('hero-heading')?.textContent?.trim() || '';
    const missingSections = REQUIRED_SECTION_IDS.filter(
      (id) => !win.document.getElementById(id)
    );

    if (rootHtml.length === 0) {
      errors.push('#root remained empty after booting built production bundle');
    }
    if (!heading) {
      errors.push('#hero-heading failed to render in built production bundle');
    }
    if (missingSections.length > 0) {
      errors.push(`Missing rendered sections after boot: ${missingSections.join(', ')}`);
    }

    return {
      ok: errors.length === 0,
      heading,
      rootLength: rootHtml.length,
      errors,
    };
  } catch (error) {
    errors.push(`Fatal boot error: ${error?.stack || error}`);
    return { ok: false, heading: '', rootLength: 0, errors };
  } finally {
    console.error = origConsoleError;
    win.removeEventListener('error', onWindowError);
    win.close();
  }
}

async function main() {
  const targetDir = process.argv[2] ? path.resolve(process.argv[2]) : DEFAULT_DIST_DIR;
  const staticCheck = verifyDistBundle(targetDir);

  if (!staticCheck.ok) {
    console.error('Bundle static verification failed:');
    for (const err of staticCheck.errors) {
      console.error(`  - ${err}`);
    }
    process.exit(1);
  }

  console.log(
    `Bundle graph OK: ${staticCheck.chunkCount} JS chunks, ${staticCheck.edgeCount} static edges, 0 circular imports.`
  );

  const smoke = await smokeTestDistBundle(targetDir, staticCheck.entryScripts[0]);
  if (!smoke.ok) {
    console.error('Bundle boot smoke test failed:');
    for (const err of smoke.errors) {
      console.error(`  - ${err}`);
    }
    process.exit(1);
  }

  console.log(
    `Bundle boot smoke test OK: mounted "${smoke.heading}" (${smoke.rootLength} chars in #root, 0 console errors).`
  );
  process.exit(0);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main();
}
