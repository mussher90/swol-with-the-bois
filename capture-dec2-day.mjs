import { chromium } from 'playwright';

(async () => {
  const browser = await chromium.launch({ headless: false });

  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
  });
  
  const page = await context.newPage();
  
  // Clear localStorage and reload to get fresh sample data
  await page.goto('http://localhost:5174');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  
  // Set up user
  console.log('Setting up user...');
  await page.waitForSelector('input[placeholder="Enter your name"]');
  await page.fill('input[placeholder="Enter your name"]', 'Alex');
  await page.click('button:has-text("Let\'s Go")');
  await page.waitForTimeout(1500);
  
  // We need to click on Dec 2 specifically
  // Look at the calendar - Dec 2 should have a workout
  console.log('Looking for Dec 2...');
  
  // Get the month/year shown
  const monthTitle = await page.locator('.month-title').textContent();
  console.log('Current month:', monthTitle);
  
  // Find all days with workouts
  const daysWithWorkouts = await page.locator('.day-cell.has-workout').count();
  console.log('Days with workouts:', daysWithWorkouts);
  
  // Click on a specific day - we need Dec 2
  // The calendar shows current month (December 2026)
  // We need to find the cell that contains "2" and has has-workout class
  const dec2Cell = page.locator('.day-cell.has-workout').filter({ hasText: '2' }).first();
  
  console.log('Clicking Dec 2...');
  await dec2Cell.click();
  await page.waitForTimeout(1500);
  
  // Check what we see
  const dayTitle = await page.locator('.day-title').textContent();
  console.log('Day title:', dayTitle);
  
  const sessionName = await page.locator('#session-name').inputValue();
  console.log('Session name:', sessionName);
  
  // Check exercises
  const exerciseCount = await page.locator('.exercise-card').count();
  console.log('Exercise cards:', exerciseCount);
  
  if (exerciseCount > 0) {
    const firstExerciseName = await page.locator('.exercise-name').first().textContent();
    console.log('First exercise:', firstExerciseName);
    
    // Expand first exercise
    console.log('Expanding first exercise...');
    await page.click('.exercise-header');
    await page.waitForTimeout(1000);
    
    // Check for last time hint
    const lastTimeHint = await page.locator('.last-time-hint').count();
    console.log('Last time hints found:', lastTimeHint);
    
    if (lastTimeHint > 0) {
      const hintText = await page.locator('.last-time-hint').textContent();
      console.log('Hint text:', hintText);
    }
    
    // Take screenshot
    console.log('Capturing screenshot...');
    await page.screenshot({
      path: '/opt/cursor/artifacts/04-day-last-time-390px.png',
    });
    console.log('✅ Screenshot captured!');
  }
  
  // Keep browser open for inspection
  await page.waitForTimeout(5000);
  
  await browser.close();
})();
