import { createRequire } from "node:module";
import { existsSync } from "node:fs";

const require = createRequire(
  existsSync(new URL("../node_modules/playwright/package.json", import.meta.url))
    ? import.meta.url
    : "/tmp/package.json",
);
const { chromium } = require("playwright");
import { mkdir } from "node:fs/promises";

const base = process.env.SCREENSHOT_BASE_URL ?? "http://127.0.0.1:3000";
const outDir = process.env.SCREENSHOT_DIR ?? "/opt/cursor/artifacts";

const user = {
  id: 1,
  email: "haesung@awsquiz.kr",
  name: "해성",
  role: "admin",
  targetCertificationType: "SAA-C03",
  solvedWorkbookIds: ["wb-saa-1"],
};

async function shot(page, name) {
  await page.addStyleTag({
    content:
      "header{position:static !important;} nextjs-portal{display:none !important;}",
  });
  const path = `${outDir}/${name}.png`;
  await page.screenshot({ path, fullPage: true });
  console.log(path);
}

async function newContext(browser, { theme, auth, viewport }) {
  const context = await browser.newContext({
    viewport,
    deviceScaleFactor: 1,
    colorScheme: theme,
  });
  await context.addInitScript(
    ({ theme, auth, user }) => {
      localStorage.setItem("aws-quiz-theme", theme);
      if (auth) {
        localStorage.setItem("aws_quiz_access", "mock-access");
        localStorage.setItem("aws_quiz_refresh", "mock-refresh");
        localStorage.setItem("aws_quiz_user", JSON.stringify(user));
      } else {
        localStorage.removeItem("aws_quiz_access");
        localStorage.removeItem("aws_quiz_refresh");
        localStorage.removeItem("aws_quiz_user");
      }
    },
    { theme, auth, user },
  );
  const page = await context.newPage();
  return { context, page };
}

async function main() {
  await mkdir(outDir, { recursive: true });
  const browser = await chromium.launch({ headless: true });
  const desktop = { width: 1440, height: 900 };
  const mobile = { width: 390, height: 844 };

  const jobs = [
    ["light", "desktop", desktop],
    ["dark", "desktop", desktop],
    ["light", "mobile", mobile],
    ["dark", "mobile", mobile],
  ];

  for (const [theme, size, viewport] of jobs) {
    const { context, page } = await newContext(browser, {
      theme,
      auth: true,
      viewport,
    });
    await page.goto(`${base}/`, { waitUntil: "networkidle" });
    await page.getByText("SAA-C03 핵심 시나리오").first().waitFor();
    if (size === "desktop" || theme === "light" || theme === "dark") {
      const keep =
        size === "desktop" ||
        (size === "mobile" && (theme === "light" || theme === "dark"));
      if (keep && (size === "desktop" || size === "mobile")) {
        await shot(page, `home-${theme}-${size}`);
      }
    }
    await context.close();
  }

  for (const [theme, size, viewport] of [
    ["light", "desktop", desktop],
    ["dark", "desktop", desktop],
    ["light", "mobile", mobile],
  ]) {
    const { context, page } = await newContext(browser, {
      theme,
      auth: true,
      viewport,
    });
    await page.goto(`${base}/Quiz?workbookId=wb-saa-1`, {
      waitUntil: "networkidle",
    });
    await page.getByText("주문 서비스가 단일 AZ").waitFor();
    await page.getByRole("button", { name: /두 AZ의 프라이빗 서브넷/ }).click();
    await shot(page, `quiz-${theme}-${size}`);
    if (size === "desktop") {
      await page.getByRole("button", { name: "제출하기" }).click();
      await page.getByRole("dialog").getByRole("button", { name: "제출하기" }).click();
      await page.getByRole("heading", { name: "채점 결과" }).waitFor();
      await shot(page, `quiz-result-${theme}-desktop`);
    }
    await context.close();
  }

  for (const theme of ["light", "dark"]) {
    const { context, page } = await newContext(browser, {
      theme,
      auth: true,
      viewport: desktop,
    });
    await page.goto(`${base}/mypage`, { waitUntil: "networkidle" });
    await page.getByRole("heading", { name: "마이페이지" }).waitFor();
    await page.getByText("SAA-C03 핵심 시나리오").first().waitFor();
    await shot(page, `mypage-${theme}-desktop`);
    await context.close();
  }

  for (const [theme, size, viewport] of [
    ["light", "desktop", desktop],
    ["dark", "desktop", desktop],
    ["light", "mobile", mobile],
  ]) {
    const { context, page } = await newContext(browser, {
      theme,
      auth: false,
      viewport,
    });
    await page.goto(`${base}/login`, { waitUntil: "networkidle" });
    await page.getByRole("button", { name: "로그인" }).waitFor();
    await shot(page, `login-${theme}-${size}`);
    await context.close();
  }

  for (const theme of ["light", "dark"]) {
    const { context, page } = await newContext(browser, {
      theme,
      auth: true,
      viewport: desktop,
    });
    await page.goto(`${base}/admin`, { waitUntil: "networkidle" });
    await page.getByText("총 가입자수").waitFor();
    await page.getByText("128", { exact: true }).waitFor();
    await shot(page, `admin-dashboard-${theme}-desktop`);
    await context.close();
  }

  for (const [theme, size, viewport] of [
    ["light", "desktop", desktop],
    ["dark", "desktop", desktop],
    ["light", "mobile", mobile],
  ]) {
    const { context, page } = await newContext(browser, {
      theme,
      auth: true,
      viewport,
    });
    await page.goto(`${base}/admin/workbook`, { waitUntil: "networkidle" });
    await page.getByText("SAA-C03 핵심 시나리오").first().waitFor();
    if (size === "mobile") {
      await page.getByRole("link", { name: "문제집" }).waitFor();
    }
    await shot(page, `admin-workbook-${theme}-${size}`);

    if (size === "desktop" && (theme === "light" || theme === "dark")) {
      await page.getByRole("button", { name: "문제집 선택" }).first().click();
      await page.getByRole("button", { name: "문제 생성" }).click();
      await page.locator("#quiz-item-form").getByText("문제 설명을 입력해주세요.").waitFor();
      await page.locator("#quiz-item-form").getByText("난이도를 선택해주세요.").waitFor();
      await shot(page, `admin-authoring-validation-${theme}-desktop`);
      const closeToast = page.getByRole("button", { name: "닫기" });
      while (await closeToast.count()) {
        await closeToast.first().click();
      }

      const stem =
        theme === "light"
          ? "프라이빗 서브넷의 배치 작업이 S3에 결과를 올려야 합니다. 인터넷 경로 없이 연결하려면?"
          : "거의 조회하지 않는 규정 준수 로그를 수년간 최저 비용으로 보관하려면?";
      const choices =
        theme === "light"
          ? ["인터넷 게이트웨이", "S3 게이트웨이 엔드포인트", "ClassicLink", "퍼블릭 서브넷의 EIP"]
          : ["S3 Standard", "S3 Glacier Deep Archive", "EBS gp3", "인스턴스 스토어"];
      await page.locator("#question-description").fill(stem);
      const choiceInputs = page.getByPlaceholder(/번 보기 내용/);
      for (let i = 0; i < choices.length; i += 1) {
        await choiceInputs.nth(i).fill(choices[i]);
      }
      await page.locator('input[name="answer-radio"][value="2"]').check({ force: true });
      await page.locator("#question-difficulty").selectOption(theme === "light" ? "중" : "하");
      await page
        .getByRole("button", { name: theme === "light" ? "네트워크" : "스토리지", exact: true })
        .click();
      await page.waitForFunction(() => {
        const form = document.querySelector("#quiz-item-form");
        const text = form?.textContent ?? "";
        const blocked = [
          "문제 설명을 입력해주세요",
          "문제 종류를 선택해주세요",
          "난이도를 선택해주세요",
          "비어 있는 보기가 있습니다",
          "정답 보기의 번호를 선택해주세요",
        ];
        return blocked.every((phrase) => !text.includes(phrase));
      });
      const descriptionClass = await page.locator("#question-description").getAttribute("class");
      if (descriptionClass?.includes("border-danger")) {
        throw new Error("문제 설명 테두리가 유효한 값에서도 오류색입니다.");
      }
      await shot(page, `admin-authoring-preview-${theme}-desktop`);
    }

    await context.close();
  }

  await browser.close();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
