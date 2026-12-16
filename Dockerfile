# 순서: 베이스 → 실행 사용자 → 의존성 → 소스 → 빌드 → 실행
FROM node:22-alpine

# 1. Alpine에서 Next.js가 쓰는 호환 라이브러리
RUN apk add --no-cache libc6-compat

# 2. 작업 디렉터리를 만들고, root 대신 node 사용자로 실행
RUN mkdir -p /app && chown node:node /app
USER node
WORKDIR /app

# 3. 의존성 설치. package 파일이 바뀔 때만 이 레이어를 다시 만든다
COPY --chown=node:node package.json package-lock.json ./
RUN npm ci

# 4. 애플리케이션 소스 복사
COPY --chown=node:node . .

# 5. 공개 환경 변수. NEXT_PUBLIC_* 는 이 시점의 값이 클라이언트 코드에 들어간다
ARG NEXT_PUBLIC_API_BASE_URL=""
ARG NEXT_PUBLIC_AUTH_TOKEN_KEY=""
ARG NEXT_PUBLIC_AUTH_REFRESH_TOKEN_KEY=""
ARG NEXT_PUBLIC_AUTH_USER_KEY=""
ENV NEXT_PUBLIC_API_BASE_URL=$NEXT_PUBLIC_API_BASE_URL
ENV NEXT_PUBLIC_AUTH_TOKEN_KEY=$NEXT_PUBLIC_AUTH_TOKEN_KEY
ENV NEXT_PUBLIC_AUTH_REFRESH_TOKEN_KEY=$NEXT_PUBLIC_AUTH_REFRESH_TOKEN_KEY
ENV NEXT_PUBLIC_AUTH_USER_KEY=$NEXT_PUBLIC_AUTH_USER_KEY

# 6. 프로덕션 빌드 후, 빌드에만 필요한 패키지 제거
RUN npm run build && npm prune --omit=dev

# 7. 서버 실행. 0.0.0.0 이어야 컨테이너 밖에서 3000 포트로 접속할 수 있다
# NODE_ENV 를 6번보다 앞에 두면 npm ci 가 빌드 도구를 빼서 빌드가 실패한다
ENV NODE_ENV=production
ENV PORT=3000
EXPOSE 3000
CMD ["npm", "run", "start", "--", "-H", "0.0.0.0", "-p", "3000"]
