import type { NextConfig } from "next";

const mockEnabled = process.env.NEXT_PUBLIC_MOCK_API === "true";

const nextConfig: NextConfig = mockEnabled
  ? {}
  : {
      turbopack: {
        resolveAlias: {
          "@/lib/mock/handle": "./lib/mock/empty.ts",
          "@/lib/mock/handle.ts": "./lib/mock/empty.ts",
        },
      },
    };

export default nextConfig;
