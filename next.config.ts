import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Vercel дээр cases/ хавтсыг серверийн кодтой хамт авч явуулна
  // (public/ хавтсанд биш тул хөтчөөс шууд татах боломжгүй)
  outputFileTracingIncludes: {
    "/**": ["./cases/**/*.json"],
  },
};

export default nextConfig;
