# Setup Guide: Gettin' Swol With The Bois

This guide explains how to set up the shared Google Sheets backend for your workout tracker.

## Option 1: Local/Demo Mode (Default)

By default, the app runs in **demo mode** with sample data stored in your browser's localStorage. No setup required—just open the app and start tracking!

This is perfect for:
- Trying out the app
- Solo tracking
- Development and testing

## Option 2: Shared Google Sheets Backend

To share workout data with your friends, set up a Google Sheet as the backend:

### Step 1: Create the Google Sheet

1. Go to [Google Sheets](https://sheets.google.com) and create a new spreadsheet
2. Name it something like "Swol Bois Tracker"
3. The Apps Script will automatically create the required tabs (`sets` and `challenges`) on first use

### Step 2: Deploy the Apps Script

1. In your Google Sheet, go to **Extensions > Apps Script**
2. Delete the default `function myFunction() {}` code
3. Copy the entire contents of `apps-script/Code.gs` from this repository
4. Paste it into the Apps Script editor
5. Click the **Save** icon (💾) and name your project (e.g., "Swol API")
6. Click **Deploy > New deployment**
7. Click the gear icon (⚙️) next to "Select type" and choose **Web app**
8. Configure the deployment:
   - **Description**: "Swol Bois API v1"
   - **Execute as**: **Me** (your Google account)
   - **Who has access**: **Anyone** (required for your friends to access)
9. Click **Deploy**
10. Review the permissions and click **Authorize access**
11. Choose your Google account and click **Allow**
12. **Copy the Web app URL** (it looks like `https://script.google.com/macros/s/XXXXX.../exec`)

### Step 3: Configure the App

1. Open the app in your browser
2. Click the **Settings** icon (⚙️) in the header
3. Paste your Web app URL into the "Google Sheets API Endpoint" field
4. Click **Save**

### Step 4: Share with Your Friends

1. Share the **Google Sheet** with your friends (give them **Editor** access)
2. Share the **Web app URL** with your friends
3. Each friend should:
   - Open the app
   - Enter their name
   - Open Settings and paste the Web app URL
   - Click Save

That's it! Everyone can now track workouts and compete in challenges together.

## How It Works

- Each person writes their own workout sets to the shared sheet
- The app reads everyone's data to calculate challenge scores and show the leaderboard
- Changes sync automatically in the background
- Offline changes are queued and synced when you're back online

## Data Structure

The Google Sheet has two tabs:

### `sets` tab
Columns: `id`, `person`, `date`, `sessionName`, `exercise`, `kg`, `reps`, `createdAt`, `updatedAt`

Each row is one set of one exercise.

### `challenges` tab
Columns: `id`, `name`, `metric`, `exerciseName`, `startDate`, `endDate`, `participants`, `createdAt`

Each row is one challenge.

## Troubleshooting

**"Failed to fetch from sheet"**
- Make sure the Web app URL is correct
- Check that the sheet is shared with your friends
- Verify that the deployment is set to "Anyone" access

**"Sync failed"**
- Your offline changes are queued and will sync automatically when connection is restored
- Check the browser console (F12) for detailed error messages

**Changes not appearing for friends**
- It can take up to 30 seconds for the app to refresh its cache
- Try pulling down to refresh or reopening the app

## Privacy & Security

- The Web app URL is public, but only people with the URL can access it
- All data is stored in your shared Google Sheet
- No data is sent to any third-party servers (except Google)
- Each user's browser stores pending changes locally until synced

## Switching Back to Local Mode

To stop using the Google Sheets backend:
1. Open Settings
2. Clear the "Google Sheets API Endpoint" field
3. Click Save

Your local demo data will be preserved in localStorage.
