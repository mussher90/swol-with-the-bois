# Rewrite Plan - Simplified Storage Model

## Status: IN PROGRESS

This document tracks the complete rewrite to the simplified one-row-per-workout model.

## Completed:
- [x] src/types.ts - New Workout/WorkoutExercise structure
- [x] src/storage/interface.ts - Simplified interface

## In Progress:
- [ ] src/storage/localAdapter.ts
- [ ] src/storage/sheetsAdapter.ts  
- [ ] src/utils/calculations.ts
- [ ] apps-script/Code.gs
- [ ] src/components/DayView.tsx - Add Save Workout button
- [ ] src/components/CalendarView.tsx
- [ ] src/components/ChallengesView.tsx
- [ ] src/components/LeaderboardView.tsx
- [ ] Tests (new)
- [ ] SETUP.md updates

## Key Changes:
1. Remove sessionName concept entirely
2. One workout = one row (person|date key)
3. Exercises stored as JSON in workout column
4. Save Workout button - no auto-sync
5. Draft persistence in localStorage
6. Unsaved changes warning

## Next: Complete all adapters and utilities, then components
