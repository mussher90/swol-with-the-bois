/**
 * Google Apps Script Web App for Gettin' Swol With The Bois
 * UPDATED: Added idempotent operations to prevent duplicates
 * 
 * This script provides a simple JSON API for reading and writing workout data
 * to a Google Sheet shared by all users.
 * 
 * Setup:
 * 1. Create a new Google Sheet with two tabs: 'sets' and 'challenges'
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
        sets: getAllSets(),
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
    const changes = data.changes || [];
    
    for (const change of changes) {
      switch (change.type) {
        case 'addSet':
          upsertSet(change.data);
          break;
        case 'updateSet':
          upsertSet(change.data);
          break;
        case 'deleteSet':
          deleteSet(change.data.id);
          break;
        case 'addChallenge':
          upsertChallenge(change.data);
          break;
        case 'updateChallenge':
          upsertChallenge(change.data);
          break;
        case 'deleteChallenge':
          deleteChallenge(change.data.id);
          break;
      }
    }
    
    return ContentService.createTextOutput(JSON.stringify({
      success: true,
      processedChanges: changes.length,
    })).setMimeType(ContentService.MimeType.JSON);
  } catch (error) {
    return ContentService.createTextOutput(JSON.stringify({
      error: error.toString(),
    })).setMimeType(ContentService.MimeType.JSON);
  }
}

// SETS OPERATIONS

function getAllSets() {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('sets');
  if (!sheet) {
    initializeSheetsStructure();
    return [];
  }
  
  const data = sheet.getDataRange().getValues();
  if (data.length <= 1) return []; // Only header row
  
  const sets = [];
  for (let i = 1; i < data.length; i++) {
    const row = data[i];
    if (row[0]) { // Check if id exists
      sets.push({
        id: row[0],
        person: row[1],
        date: row[2],
        sessionName: row[3],
        exercise: row[4],
        kg: parseFloat(row[5]) || 0,
        reps: parseInt(row[6]) || 0,
        createdAt: row[7],
        updatedAt: row[8],
      });
    }
  }
  
  return sets;
}

function upsertSet(set) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('sets');
  if (!sheet) {
    initializeSheetsStructure();
    return upsertSet(set);
  }
  
  const data = sheet.getDataRange().getValues();
  
  // Check if set with this id already exists
  for (let i = 1; i < data.length; i++) {
    if (data[i][0] === set.id) {
      // Update existing row
      sheet.getRange(i + 1, 1, 1, 9).setValues([[
        set.id,
        set.person,
        set.date,
        set.sessionName,
        set.exercise,
        set.kg,
        set.reps,
        set.createdAt,
        set.updatedAt,
      ]]);
      return;
    }
  }
  
  // Insert new row if not found
  sheet.appendRow([
    set.id,
    set.person,
    set.date,
    set.sessionName,
    set.exercise,
    set.kg,
    set.reps,
    set.createdAt,
    set.updatedAt,
  ]);
}

function deleteSet(id) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('sets');
  if (!sheet) return;
  
  const data = sheet.getDataRange().getValues();
  for (let i = 1; i < data.length; i++) {
    if (data[i][0] === id) {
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
  
  // Check if challenge with this id already exists
  for (let i = 1; i < data.length; i++) {
    if (data[i][0] === challenge.id) {
      // Update existing row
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
  
  // Insert new row if not found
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
  
  let setsSheet = ss.getSheetByName('sets');
  if (!setsSheet) {
    setsSheet = ss.insertSheet('sets');
    setsSheet.appendRow(['id', 'person', 'date', 'sessionName', 'exercise', 'kg', 'reps', 'createdAt', 'updatedAt']);
    setsSheet.getRange(1, 1, 1, 9).setFontWeight('bold');
  }
  
  let challengesSheet = ss.getSheetByName('challenges');
  if (!challengesSheet) {
    challengesSheet = ss.insertSheet('challenges');
    challengesSheet.appendRow(['id', 'name', 'metric', 'exerciseName', 'startDate', 'endDate', 'participants', 'createdAt']);
    challengesSheet.getRange(1, 1, 1, 8).setFontWeight('bold');
  }
}
