import type { NextConfig } from "next";
const config: NextConfig = { reactStrictMode: true, experimental: { serverActions: { bodySizeLimit: "4mb" } }, outputFileTracingIncludes: { "/**": ["./data/**/*"] } };
export default config;
