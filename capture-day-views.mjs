import { chromium } from 'playwright';

(async () => {
  const browser = await chromium.launch();

  // Helper to set up user and navigate to day with workout
  async function setupAndNavigateToDay(page) {
    await page.goto('http://localhost:5174');
    
    // Clear localStorage first to get fresh sample data
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    
    // Set up user
    await page.waitForSelector('input[placeholder="Enter your name"]');
    await page.fill('input[placeholder="Enter your name"]', 'Alex');
    await page.click('button:has-text("Let\'s Go")');
    await page.waitForTimeout(1000);
    
    // Click on Dec 2 which has workout data for Alex
    const dayCell = page.locator('.day-cell.has-workout').first();
    await dayCell.click();
    await page.waitForTimeout(1000);
  }

  // 390px viewport - expanded view
  console.log('Capturing day view (expanded) at 390px...');
  const context390 = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
  });
  
  const page390 = await context390.newPage();
  await setupAndNavigateToDay(page390);
  
  // Expand first exercise (Bench Press)
  await page390.click('.exercise-header');
  await page390.waitForTimeout(500);
  
  await page390.screenshot({
    path: '/opt/cursor/artifacts/04-day-expanded-390px.png',
  });
  
  await page390.close();
  await context390.close();

  // 320px viewport - expanded view
  console.log('Capturing day view (expanded) at 320px...');
  const context320 = await browser.newContext({
    viewport: { width: 320, height: 568 },
    deviceScaleFactor: 2,
  });
  
  const page320 = await context320.newPage();
  await setupAndNavigateToDay(page320);
  
  // Expand first exercise (Bench Press)
  await page320.click('.exercise-header');
  await page320.waitForTimeout(500);
  
  await page320.screenshot({
    path: '/opt/cursor/artifacts/04-day-expanded-320px.png',
  });
  
  await page320.close();
  await context320.close();

  await browser.close();
  console.log('✅ Day view screenshots captured at both widths!');
})();
