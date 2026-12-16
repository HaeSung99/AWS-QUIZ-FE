import type { NextConfig } from "next";

const mockEnabled = process.env.NEXT_PUBLIC_MOCK_API === "true";

const nextConfig: NextConfig = {
  // Docker 실행 이미지는 이 출력의 server.js 만 실행한다.
  output: "standalone",
  ...(mockEnabled
    ? {}
    : {
        turbopack: {
          resolveAlias: {
            "@/lib/mock/handle": "./lib/mock/empty.ts",
            "@/lib/mock/handle.ts": "./lib/mock/empty.ts",
          },
        },
      }),
};

export default nextConfig;
