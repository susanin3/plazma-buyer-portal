import { test, expect } from "@playwright/test";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

test("данные, фильтры, поиск и отсутствие горизонтальной прокрутки", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Заявка № 853933" }),
  ).toBeVisible();
  await expect(page.locator("tbody tr")).toHaveCount(10);
  await expect(page.locator(".total-amount")).toHaveText(/131\s786\s₽/);
  await expect(page.locator(".payer-card")).toContainText("0000000000");
  await expect(page.locator(".payer-card")).toBeVisible();
  await expect(page.locator(".pending-row .line-total")).toHaveText("—");
  await page.getByRole("button", { name: "В подборе 1" }).click();
  await expect(page.locator("tbody tr")).toHaveCount(1);
  await expect(page.locator("tbody")).toContainText("Тройник DN160/110 45°");
  await page.getByRole("button", { name: "Все 10", exact: true }).click();
  await page.getByRole("searchbox").fill("DEMO-008");
  await expect(page.locator("tbody tr")).toHaveCount(1);
  await expect(page.locator("tbody")).toContainText("48 700");
  await page.getByRole("searchbox").fill("несуществующий товар");
  await expect(page.getByText("Товары не найдены")).toBeVisible();
  await page.getByRole("button", { name: "Сбросить поиск и фильтр" }).click();
  await expect(page.locator("tbody tr")).toHaveCount(10);
  await page.screenshot({
    path: `/tmp/plazma-${test.info().project.name}.png`,
    fullPage: true,
  });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  expect(errors).toEqual([]);
});

test("переходы, независимая оплата и подтверждение 9 позиций", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Сменить состояние" }).click();
  const stage = page.getByLabel("Обработка заявки");
  const payment = page.getByLabel("Оплата", { exact: true });
  await stage.selectOption("received");
  await expect(page.locator(".total-amount")).toHaveText("Уточняем");
  await expect(page.locator(".pending-row")).toHaveCount(10);
  await stage.selectOption("approval");
  await expect(page.locator(".pending-row")).toContainText(
    "Не включено в предложение и счёт",
  );
  await page.getByRole("button", { name: "Согласовать 9 позиций" }).click();
  await expect(page.getByRole("dialog")).toContainText("131 786");
  await page.getByRole("button", { name: "Подтвердить", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Готовим ваш заказ к отгрузке" }),
  ).toBeVisible();
  await expect(page.locator(".payment-pill")).toHaveText("Не оплачен");
  await payment.selectOption("paid");
  await expect(page.locator(".payment-pill")).toHaveText("Оплачен");
  await stage.selectOption("shipped");
  await expect(
    page.getByRole("heading", { name: "Ваш заказ отгружен" }),
  ).toBeVisible();
  await expect(payment).toBeDisabled();
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Подбираем товары для вас" }),
  ).toBeVisible();
});

test("скачивание исходного PDF, документы и доступный диалог", async ({
  page,
}) => {
  await page.goto("/");
  const downloadPromise = page.waitForEvent("download");
  await page
    .locator(".summary-card")
    .getByRole("link", { name: "Скачать счёт" })
    .click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe("invoice-demo.pdf");
  const downloaded = readFileSync((await download.path())!);
  const source = readFileSync("public/materials/invoice-demo.pdf");
  expect(createHash("sha256").update(downloaded).digest("hex")).toBe(
    createHash("sha256").update(source).digest("hex"),
  );
  await page.getByRole("button", { name: "Документы", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Счёт № DEMO-853933", exact: true }),
  ).toBeVisible();
  await page
    .locator("nav")
    .getByRole("button", { name: /^Мои заявки/ })
    .click();
  await expect(page.locator("tbody tr")).toHaveCount(10);
  if (test.info().project.name === "desktop") {
    await page.getByRole("button", { name: "Связаться с нами" }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);
  }
});
