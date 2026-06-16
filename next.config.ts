import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Turbopack is the default in Next.js 16; empty config silences the no-webpack warning
  turbopack: {},
  // Ensure sql.js WASM binary is included in the Vercel serverless function bundle
  outputFileTracingIncludes: {
    "/api/query": ["./node_modules/sql.js/dist/sql-wasm.wasm"],
  },
};

export default nextConfig;
