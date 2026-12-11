import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Prisma runs with engineType = "client" (WASM query compiler). The compiler
  // wasm is loaded from node_modules/.prisma/client at runtime, but the
  // bundler's file tracing does not follow that dynamic read — force-include
  // it so serverless deploys (Vercel) do not fail with ENOENT on
  // query_compiler_bg.wasm.
  outputFileTracingIncludes: {
    "/**": ["./node_modules/.prisma/client/**/*"],
  },
};

export default nextConfig;
