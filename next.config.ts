import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Docker 실행 이미지는 이 출력의 server.js 만 실행한다.
  output: "standalone",
};

export default nextConfig;
