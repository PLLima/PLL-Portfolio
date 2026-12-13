import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";

/**
 * Fails the production build if Rollup emits any static circular import cycle
 * between JS chunks (e.g., vendor-react <-> vendor-i18n via commonjsHelpers).
 */
function failOnCircularChunks(): Plugin {
  return {
    name: "fail-on-circular-chunks",
    generateBundle(_options, bundle) {
      const graph = new Map<string, string[]>();
      for (const item of Object.values(bundle)) {
        if (item.type === "chunk") {
          graph.set(item.fileName, [...item.imports]);
        }
      }

      const state = new Map<string, 0 | 1 | 2>();
      const stack: string[] = [];

      const dfs = (node: string): string[] | null => {
        state.set(node, 1);
        stack.push(node);

        for (const next of graph.get(node) ?? []) {
          if (!graph.has(next)) continue;
          const nextState = state.get(next) ?? 0;
          if (nextState === 1) {
            const start = stack.indexOf(next);
            return [...stack.slice(start), next];
          }
          if (nextState === 0) {
            const cycle = dfs(next);
            if (cycle) return cycle;
          }
        }

        stack.pop();
        state.set(node, 2);
        return null;
      };

      for (const node of graph.keys()) {
        if ((state.get(node) ?? 0) === 0) {
          const cycle = dfs(node);
          if (cycle) {
            this.error(`Circular static chunk import detected: ${cycle.join(" -> ")}`);
          }
        }
      }
    },
  };
}

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 8080,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:5001',
        changeOrigin: true,
      }
    }
  },
  base: '/',
  build: {
    // Single-route SPA entry (~217 kB gzipped); keep Rollup's automatic chunking
    // rather than manually splitting React from CJS/React-dependent libraries.
    chunkSizeWarningLimit: 800,
    rollupOptions: {
      onwarn(warning, warn) {
        if (warning.code === "CIRCULAR_DEPENDENCY") {
          throw new Error(`Rollup circular dependency detected: ${warning.message}`);
        }
        warn(warning);
      },
    },
  },
  plugins: [
    react(),
    mode === "development" && componentTagger(),
    failOnCircularChunks(),
  ].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
}));
