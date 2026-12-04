import { chromium } from 'playwright';

(async () => {
  const browser = await chromium.launch();
  
  // Mobile viewport (390px)
  const mobileContext = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
  });

  // 1. Welcome screen
  console.log('Capturing welcome screen...');
  const welcomePage = await mobileContext.newPage();
  await welcomePage.goto('http://localhost:5174');
  await welcomePage.waitForTimeout(1000);
  await welcomePage.screenshot({
    path: '/opt/cursor/artifacts/01-welcome.png',
  });
  await welcomePage.close();

  // Set up user for remaining screenshots
  const page = await mobileContext.newPage();
  await page.goto('http://localhost:5174');
  await page.waitForSelector('input[placeholder="Enter your name"]');
  await page.fill('input[placeholder="Enter your name"]', 'Alex');
  await page.click('button:has-text("Let\'s Go")');
  await page.waitForTimeout(1000);

  // 2. Calendar view
  console.log('Capturing calendar view...');
  await page.screenshot({
    path: '/opt/cursor/artifacts/02-calendar.png',
  });

  // 3. Day view - click on a day with workout
  console.log('Capturing day view (collapsed)...');
  const dayWithWorkout = page.locator('.day-cell.has-workout').first();
  await dayWithWorkout.click();
  await page.waitForTimeout(1000);
  await page.screenshot({
    path: '/opt/cursor/artifacts/03-day-collapsed.png',
  });

  // 4. Day view - expand an exercise
  console.log('Capturing day view (expanded)...');
  await page.click('.exercise-header');
  await page.waitForTimeout(500);
  await page.screenshot({
    path: '/opt/cursor/artifacts/04-day-expanded.png',
  });

  // Go back to calendar
  await page.click('.back-btn');
  await page.waitForTimeout(500);

  // 5. Challenges view
  console.log('Capturing challenges view...');
  await page.click('button[aria-label="Challenges"]');
  await page.waitForTimeout(1000);
  await page.screenshot({
    path: '/opt/cursor/artifacts/05-challenges.png',
  });

  // 6. New challenge modal
  console.log('Capturing new challenge modal...');
  await page.click('button:has-text("+ New")');
  await page.waitForTimeout(500);
  await page.screenshot({
    path: '/opt/cursor/artifacts/06-new-challenge.png',
  });

  // Close modal
  await page.click('button:has-text("Cancel")');
  await page.waitForTimeout(300);

  // 7. Leaderboard view
  console.log('Capturing leaderboard view...');
  await page.click('button[aria-label="Leaderboard"]');
  await page.waitForTimeout(1000);
  await page.screenshot({
    path: '/opt/cursor/artifacts/07-leaderboard.png',
  });

  await page.close();
  await mobileContext.close();

  // 8. Header wrapping on 320px viewport
  console.log('Capturing header on 320px viewport...');
  const narrowContext = await browser.newContext({
    viewport: { width: 320, height: 568 },
    deviceScaleFactor: 2,
  });
  const narrowPage = await narrowContext.newPage();
  await narrowPage.goto('http://localhost:5174');
  
  // Set user to skip welcome
  await narrowPage.waitForSelector('input[placeholder="Enter your name"]');
  await narrowPage.fill('input[placeholder="Enter your name"]', 'Alex');
  await narrowPage.click('button:has-text("Let\'s Go")');
  await narrowPage.waitForTimeout(1000);
  
  await narrowPage.screenshot({
    path: '/opt/cursor/artifacts/08-header-320px.png',
    clip: { x: 0, y: 0, width: 320, height: 150 },
  });
  
  await narrowPage.close();
  await narrowContext.close();

  await browser.close();
  console.log('\n✅ All screenshots captured successfully!');
})();
