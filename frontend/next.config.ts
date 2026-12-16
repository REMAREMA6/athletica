import type { NextConfig } from "next";
const config: NextConfig = { reactStrictMode: true, outputFileTracingIncludes: { "/**": ["./data/**/*"] } };
export default config;
