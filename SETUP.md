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
3. The Apps Script will automatically create the required tabs (`workouts` and `challenges`) on first use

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

1. Share the **app URL** with your friends
2. Share the **Web app URL** with your friends
3. Each friend should:
   - Open the app
   - Enter their name
   - Open Settings and paste the Web app URL
   - Click Save

That's it! Everyone can now track workouts and compete in challenges together.

**Note:** You do NOT need to share the Google Sheet with your friends. The script runs as the owner (you) and is set to "Anyone" access, so only the app URL and script URL are needed.

## How It Works

- Each person writes their workouts to the shared sheet
- One workout per person per day (key: `person|date`)
- Each workout contains all exercises for that day as JSON
- Changes are saved when you click "Save Workout"
- Drafts are persisted locally so you never lose unsaved work

## Data Structure

The Google Sheet has two tabs:

### `workouts` tab
Columns: `key`, `person`, `date`, `workout`, `updatedAt`

Each row is one workout. The `workout` column contains JSON with all exercises and their sets for that day.

Example workout JSON:
```json
[
  {
    "name": "Bench Press",
    "sets": [
      { "kg": 80, "reps": 8 },
      { "kg": 80, "reps": 8 },
      { "kg": 80, "reps": 7 }
    ]
  },
  {
    "name": "Squat",
    "sets": [
      { "kg": 100, "reps": 10 },
      { "kg": 100, "reps": 10 }
    ]
  }
]
```

### `challenges` tab
Columns: `id`, `name`, `metric`, `exerciseName`, `startDate`, `endDate`, `participants`, `createdAt`

Each row is one challenge.

## Troubleshooting

**"Failed to fetch from sheet"**
- Make sure the Web app URL is correct
- Verify that the deployment is set to "Anyone" access

**"Failed to save workout"**
- Check the browser console (F12) for detailed error messages
- Try redeploying the Apps Script

**Changes not appearing for friends**
- It can take up to 30 seconds for the app to refresh its cache
- Try pulling down to refresh or reopening the app

## Privacy & Security

- The Web app URL is public, but only people with the URL can access it
- All data is stored in your shared Google Sheet
- No data is sent to any third-party servers (except Google)
- Drafts are stored locally in your browser until saved

## Switching Back to Local Mode

To stop using the Google Sheets backend:
1. Open Settings
2. Clear the "Google Sheets API Endpoint" field
3. Click Save

Your local demo data will be preserved in localStorage.
