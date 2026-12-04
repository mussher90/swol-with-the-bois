/**
 * Google Apps Script Web App for Gettin' Swol With The Bois
 * 
 * This script provides a simple JSON API for reading and writing workout data
 * to a Google Sheet shared by all users.
 * 
 * Setup:
 * 1. Create a new Google Sheet with two tabs: 'workouts' and 'challenges'
 * 2. Open Extensions > Apps Script
 * 3. Replace the default code with this file
 * 4. Deploy as Web App (Deploy > New deployment)
 * 5. Set "Execute as: Me" and "Who has access: Anyone"
 * 6. Copy the deployment URL
 */

function doGet(e) {
  try {
    const action = e.parameter.action;
    
    if (action === 'getAll') {
      return ContentService.createTextOutput(JSON.stringify({
        workouts: getAllWorkouts(),
        challenges: getAllChallenges(),
      })).setMimeType(ContentService.MimeType.JSON);
    }
    
    return ContentService.createTextOutput(JSON.stringify({
      error: 'Unknown action',
    })).setMimeType(ContentService.MimeType.JSON);
  } catch (error) {
    return ContentService.createTextOutput(JSON.stringify({
      error: error.toString(),
    })).setMimeType(ContentService.MimeType.JSON);
  }
}

function doPost(e) {
  try {
    const data = JSON.parse(e.postData.contents);
    const action = data.action;
    
    if (action === 'saveWorkout') {
      upsertWorkout(data.workout);
      return ContentService.createTextOutput(JSON.stringify({
        success: true,
      })).setMimeType(ContentService.MimeType.JSON);
    }
    
    if (action === 'deleteWorkout') {
      deleteWorkout(data.key);
      return ContentService.createTextOutput(JSON.stringify({
        success: true,
      })).setMimeType(ContentService.MimeType.JSON);
    }
    
    if (action === 'addChallenge') {
      upsertChallenge(data.challenge);
      return ContentService.createTextOutput(JSON.stringify({
        success: true,
      })).setMimeType(ContentService.MimeType.JSON);
    }
    
    if (action === 'updateChallenge') {
      upsertChallenge(data.challenge);
      return ContentService.createTextOutput(JSON.stringify({
        success: true,
      })).setMimeType(ContentService.MimeType.JSON);
    }
    
    if (action === 'deleteChallenge') {
      deleteChallenge(data.id);
      return ContentService.createTextOutput(JSON.stringify({
        success: true,
      })).setMimeType(ContentService.MimeType.JSON);
    }
    
    return ContentService.createTextOutput(JSON.stringify({
      error: 'Unknown action',
    })).setMimeType(ContentService.MimeType.JSON);
  } catch (error) {
    return ContentService.createTextOutput(JSON.stringify({
      error: error.toString(),
    })).setMimeType(ContentService.MimeType.JSON);
  }
}

// WORKOUTS OPERATIONS

function getAllWorkouts() {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('workouts');
  if (!sheet) {
    initializeSheetsStructure();
    return [];
  }
  
  const data = sheet.getDataRange().getValues();
  if (data.length <= 1) return [];
  
  const workouts = [];
  for (let i = 1; i < data.length; i++) {
    const row = data[i];
    if (row[0]) {
      workouts.push({
        key: row[0],
        person: row[1],
        date: row[2],
        workout: JSON.parse(row[3] || '[]'),
        updatedAt: row[4],
      });
    }
  }
  
  return workouts;
}

function upsertWorkout(workout) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('workouts');
  if (!sheet) {
    initializeSheetsStructure();
    return upsertWorkout(workout);
  }
  
  const data = sheet.getDataRange().getValues();
  
  for (let i = 1; i < data.length; i++) {
    if (data[i][0] === workout.key) {
      sheet.getRange(i + 1, 1, 1, 5).setValues([[
        workout.key,
        workout.person,
        workout.date,
        JSON.stringify(workout.workout),
        workout.updatedAt,
      ]]);
      return;
    }
  }
  
  sheet.appendRow([
    workout.key,
    workout.person,
    workout.date,
    JSON.stringify(workout.workout),
    workout.updatedAt,
  ]);
}

function deleteWorkout(key) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('workouts');
  if (!sheet) return;
  
  const data = sheet.getDataRange().getValues();
  for (let i = 1; i < data.length; i++) {
    if (data[i][0] === key) {
      sheet.deleteRow(i + 1);
      return;
    }
  }
}

// CHALLENGES OPERATIONS

function getAllChallenges() {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('challenges');
  if (!sheet) {
    initializeSheetsStructure();
    return [];
  }
  
  const data = sheet.getDataRange().getValues();
  if (data.length <= 1) return [];
  
  const challenges = [];
  for (let i = 1; i < data.length; i++) {
    const row = data[i];
    if (row[0]) {
      challenges.push({
        id: row[0],
        name: row[1],
        metric: row[2],
        exerciseName: row[3] || undefined,
        startDate: row[4],
        endDate: row[5],
        participants: JSON.parse(row[6] || '[]'),
        createdAt: row[7],
      });
    }
  }
  
  return challenges;
}

function upsertChallenge(challenge) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('challenges');
  if (!sheet) {
    initializeSheetsStructure();
    return upsertChallenge(challenge);
  }
  
  const data = sheet.getDataRange().getValues();
  
  for (let i = 1; i < data.length; i++) {
    if (data[i][0] === challenge.id) {
      sheet.getRange(i + 1, 1, 1, 8).setValues([[
        challenge.id,
        challenge.name,
        challenge.metric,
        challenge.exerciseName || '',
        challenge.startDate,
        challenge.endDate,
        JSON.stringify(challenge.participants),
        challenge.createdAt,
      ]]);
      return;
    }
  }
  
  sheet.appendRow([
    challenge.id,
    challenge.name,
    challenge.metric,
    challenge.exerciseName || '',
    challenge.startDate,
    challenge.endDate,
    JSON.stringify(challenge.participants),
    challenge.createdAt,
  ]);
}

function deleteChallenge(id) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('challenges');
  if (!sheet) return;
  
  const data = sheet.getDataRange().getValues();
  for (let i = 1; i < data.length; i++) {
    if (data[i][0] === id) {
      sheet.deleteRow(i + 1);
      return;
    }
  }
}

// INITIALIZATION

function initializeSheetsStructure() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  
  let workoutsSheet = ss.getSheetByName('workouts');
  if (!workoutsSheet) {
    workoutsSheet = ss.insertSheet('workouts');
    workoutsSheet.appendRow(['key', 'person', 'date', 'workout', 'updatedAt']);
    workoutsSheet.getRange(1, 1, 1, 5).setFontWeight('bold');
  }
  
  let challengesSheet = ss.getSheetByName('challenges');
  if (!challengesSheet) {
    challengesSheet = ss.insertSheet('challenges');
    challengesSheet.appendRow(['id', 'name', 'metric', 'exerciseName', 'startDate', 'endDate', 'participants', 'createdAt']);
    challengesSheet.getRange(1, 1, 1, 8).setFontWeight('bold');
  }
}
