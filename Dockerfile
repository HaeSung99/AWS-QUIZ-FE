# 위에서 아래로 세 단계다.
# 1) 패키지 설치  2) Next 빌드  3) 실행에 필요한 파일만 담아 기동

# 1. 패키지 설치
# package 파일이 그대로면 이 단계는 다시 실행하지 않는다.
FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

# 2. 앱 빌드
FROM node:22-alpine AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

# 브라우저에 박히는 값. next build 할 때 코드에 들어간다.
# 실행 중인 컨테이너의 환경 변수로는 이 값들이 바뀌지 않는다.
ARG NEXT_PUBLIC_API_BASE_URL=""
ARG NEXT_PUBLIC_AUTH_TOKEN_KEY=""
ARG NEXT_PUBLIC_AUTH_REFRESH_TOKEN_KEY=""
ARG NEXT_PUBLIC_AUTH_USER_KEY=""
ENV NEXT_PUBLIC_API_BASE_URL=$NEXT_PUBLIC_API_BASE_URL
ENV NEXT_PUBLIC_AUTH_TOKEN_KEY=$NEXT_PUBLIC_AUTH_TOKEN_KEY
ENV NEXT_PUBLIC_AUTH_REFRESH_TOKEN_KEY=$NEXT_PUBLIC_AUTH_REFRESH_TOKEN_KEY
ENV NEXT_PUBLIC_AUTH_USER_KEY=$NEXT_PUBLIC_AUTH_USER_KEY
ENV NEXT_TELEMETRY_DISABLED=1

RUN npm run build

# 3. 실행 이미지
# next.config 의 output: "standalone" 이 server.js 를 만들어 둔다.
# 컴파일러와 빌드용 패키지는 이 이미지에 넣지 않는다.
FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
# 컨테이너 밖에서도 접속되도록 모든 주소에 연다.
ENV HOSTNAME=0.0.0.0

COPY --from=builder --chown=node:node /app/public ./public
COPY --from=builder --chown=node:node /app/.next/standalone ./
COPY --from=builder --chown=node:node /app/.next/static ./.next/static

USER node
EXPOSE 3000
CMD ["node", "server.js"]
