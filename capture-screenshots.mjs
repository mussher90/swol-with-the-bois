import { chromium } from 'playwright';

const screenshots = [
  { name: 'welcome', path: '/', wait: 1000 },
  { name: 'calendar', path: '/', setupUser: true, wait: 1000 },
  { name: 'day-view', path: '/', setupUser: true, clickDate: true, wait: 1000 },
  { name: 'challenges', path: '/', setupUser: true, clickTab: 'challenges', wait: 1000 },
  { name: 'leaderboard', path: '/', setupUser: true, clickTab: 'leaderboard', wait: 1000 },
];

(async () => {
  const browser = await chromium.launch();
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
  });

  for (const shot of screenshots) {
    const page = await context.newPage();
    
    await page.goto('http://localhost:5174' + shot.path);
    
    if (shot.setupUser && shot.name !== 'welcome') {
      // Set up user (skip welcome screen)
      const welcomeVisible = await page.locator('input[placeholder="Enter your name"]').isVisible({ timeout: 1000 }).catch(() => false);
      if (welcomeVisible) {
        await page.fill('input[placeholder="Enter your name"]', 'Alex');
        await page.click('button:has-text("Let\'s Go")');
        await page.waitForTimeout(500);
      }
    }
    
    if (shot.clickTab) {
      await page.click(`button:has-text("${shot.clickTab.charAt(0).toUpperCase() + shot.clickTab.slice(1)}")`);
      await page.waitForTimeout(500);
    }
    
    if (shot.clickDate) {
      // Click on a date with a workout
      const dayWithWorkout = page.locator('.day-cell.has-workout').first();
      if (await dayWithWorkout.isVisible({ timeout: 1000 }).catch(() => false)) {
        await dayWithWorkout.click();
        await page.waitForTimeout(500);
      }
    }
    
    await page.waitForTimeout(shot.wait);
    
    await page.screenshot({
      path: `/opt/cursor/artifacts/${shot.name}.png`,
      fullPage: false,
    });
    
    console.log(`✓ Captured ${shot.name}.png`);
    
    await page.close();
  }

  await browser.close();
  console.log('All screenshots captured!');
})();
