import { expect, test, type Page } from '@playwright/test';

async function installTelegramMock(page: Page, userFirstName = 'آوا'): Promise<void> {
  await page.route('https://telegram.org/**', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/javascript',
      body: `
        window.__tgAlerts = [];
        window.Telegram = {
          WebApp: {
            initData: "auth_date=${Math.floor(Date.now() / 1000)}&hash=test",
            initDataUnsafe: { user: { id: 101, first_name: ${JSON.stringify(userFirstName)} } },
            ready: () => {},
            expand: () => {},
            MainButton: { show: () => {}, hide: () => {}, setText: () => {}, onClick: () => {}, offClick: () => {}, enable: () => {}, disable: () => {}, showProgress: () => {}, hideProgress: () => {} },
            BackButton: { show: () => {}, hide: () => {}, onClick: () => {}, offClick: () => {} },
            CloudStorage: { getItem: (_k, cb) => cb(null, ""), setItem: (_k, _v, cb) => cb(null, true) },
            HapticFeedback: { impactOccurred: () => {}, notificationOccurred: () => {}, selectionChanged: () => {} },
            showAlert: (msg, cb) => { window.__tgAlerts.push(msg); if (cb) cb(); }
          }
        };
      `,
    });
  });
}

test.describe('Insight Mini App End-to-End Flows', () => {
  test('Quiz flow renders 96 questions dynamically, preserves little.webp, avoids initial audio download, and tracks answers', async ({
    page,
  }) => {
    await installTelegramMock(page);
    const audioRequests: string[] = [];
    page.on('request', (req) => {
      if (req.url().includes('bg-music.mp3')) {
        audioRequests.push(req.url());
      }
    });

    await page.goto('./?flow=quiz');
    await expect(page.locator('#quiz-counter')).toHaveText('۱ از ۹۶');
    await expect(page.locator('.quiz-artwork-img')).toBeVisible();
    expect(audioRequests).toEqual([]);

    await page.locator('.likert-option[data-score="4"]').click();
    await expect(page.locator('#quiz-counter')).toHaveText('۲ از ۹۶');

    await page.locator('#btn-quiz-prev').click();
    await expect(page.locator('#quiz-counter')).toHaveText('۱ از ۹۶');
  });

  test('Basic Result renders prose chapters, interactive RadarChart, and Telegram Order CTA', async ({
    page,
  }) => {
    await installTelegramMock(page);
    await page.route('**/assessment/receive-result', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          report_text: [
            '🌱 نقطه‌ی شروع',
            'متن اول تحلیل شما با **نکته کلیدی**.',
            '',
            '💡 زاویه پنهان',
            'اینجا ادامه تحلیل برای تست نمایش داده می‌شود.',
          ].join('\n'),
          sakinorva_result: {
            grant_type: 'INTJ',
            cognitive_functions: {
              Ni: 42.1,
              Ne: 29.3,
              Ti: 37.5,
              Te: 34.0,
              Fi: 24.5,
              Fe: 18.0,
              Si: 21.4,
              Se: 15.2,
            },
          },
        }),
      });
    });

    await page.route('**/orders/create-telegram-order', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true, message: 'invoice_sent' }),
      });
    });

    await page.goto('./?flow=result');
    await expect(page.locator('.display-title')).toHaveText('نقطه‌ی شروع');

    await page.locator('[data-result-tab="map"]').click();
    await expect(page.locator('#result-map-pane')).toBeVisible();
    await expect(page.locator('.readout-title')).toHaveText('الگویابی');

    await page.locator('.radar-pill').nth(4).click();
    await expect(page.locator('.readout-title')).toHaveText('منطق درونی');

    await page.locator('[data-result-tab="story"]').click();
    await page.locator('.clean-pager-btn').nth(1).click();
    await expect(page.locator('#btn-order-inner-world')).toBeVisible();

    const orderResponsePromise = page.waitForResponse('**/orders/create-telegram-order');
    await page.locator('#btn-order-inner-world').click();
    await orderResponsePromise;

    await expect
      .poll(() =>
        page.evaluate(
          () => (window as unknown as { __tgAlerts?: string[] }).__tgAlerts?.length ?? 0,
        ),
      )
      .toBe(1);
  });

  test('Inner World supports optional chapters, TOC BottomSheet, and persisted micro-experiment toggle', async ({
    page,
  }) => {
    await installTelegramMock(page);
    await page.route('**/subscription/receive-sub-analysis', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          inner_world_analysis: {
            version: 1,
            sections: [
              { id: 'sec1', type: 'discover', title: 'لایه اول', content: 'متن فصل اول.' },
              { id: 'sec2', type: 'mirror', title: 'آینه بیرونی', content: 'متن فصل آینه.' },
              { id: 'sec3', type: 'test', title: 'تمرین ۹۰ ثانیه', content: 'یک بار امتحان کن.' },
            ],
          },
        }),
      });
    });

    await page.goto('./?flow=inner_world');
    await expect(page.locator('#inner-toc-label')).toHaveText('فصل ۱ از ۳');

    await page.locator('#btn-open-toc').click();
    await expect(page.locator('.toc-sheet')).toBeVisible();
    await page.locator('.toc-item').nth(2).click();

    const expBtn = page.locator('#btn-exp-check');
    await expect(expBtn).toHaveAttribute('aria-pressed', 'false');
    await expBtn.click();
    await expect(expBtn).toHaveAttribute('aria-pressed', 'true');
  });

  test('Comparison strips footer into CTA, guards missing IDs, and avoids overflow on 320px–430px viewports', async ({
    page,
  }) => {
    await installTelegramMock(page);
    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.route('**/comparison/receive-comparison-result', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          comparison_result: [
            'شروع‌کننده: سارا',
            'شرکت‌کننده: نیما',
            '## هم‌افزایی و نقاط قوت',
            'این دو ذهن مسیر هم را کامل می‌کنند.',
            '## تفاوت ریتم',
            'سرعت تصمیم متفاوت است.اگر برای کشفِ این بخش‌ها کنجکاو هستید، <b>«جهان درون شما»</b> دقیقاً برای همین ادامه‌ی مسیر طراحی شده است.',
          ].join('\n'),
        }),
      });
    });

    for (const width of [320, 360, 390, 430]) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto('./?flow=comparison&comparison_request_id=7');
      await expect(page.locator('.name-a')).toHaveText('سارا');
      await expect(page.locator('.comparison-wave-canvas')).toBeVisible();

      const hasOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      );
      expect(hasOverflow).toBe(false);
    }

    await page.locator('[data-lens="rhythm"]').click();
    await expect(page.locator('#btn-cmp-open-inner')).toBeVisible();

    await page.goto('./?flow=comparison');
    await expect(page.locator('.state-overlay-title')).toContainText('شناسه مقایسه');

    // Touch target >= 44px audit on Home
    await page.goto('./');
    const quizBox = await page.locator('#btn-go-quiz').boundingBox();
    expect(quizBox?.height).toBeGreaterThanOrEqual(44);
    expect(pageErrors).toEqual([]);
  });
});
