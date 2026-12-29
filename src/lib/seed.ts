import type { Exercise, Program } from "./types";

// Starter content so the app is usable on day one.
// Replace or extend all of this from the Manage content screen.
const e = (
  id: string,
  name: string,
  muscle: Exercise["muscle"],
  equipment: string,
  instructions: string,
): Exercise => ({ id, name, muscle, equipment, instructions });

export const SEED_EXERCISES: Exercise[] = [
  e("bench-press", "Barbell bench press", "Chest", "Barbell", "Lower the bar to mid-chest, press up until arms are straight."),
  e("db-press", "Dumbbell bench press", "Chest", "Dumbbells", "Press both dumbbells up from chest level, lower under control."),
  e("incline-db-press", "Incline dumbbell press", "Chest", "Dumbbells", "Bench at about 30 degrees. Press up and slightly back."),
  e("push-up", "Push-up", "Chest", "Bodyweight", "Body in a straight line, chest to the floor, push back up."),
  e("lat-pulldown", "Lat pulldown", "Back", "Cable machine", "Pull the bar to your upper chest, elbows down and back."),
  e("barbell-row", "Barbell row", "Back", "Barbell", "Hinge forward, pull the bar to your lower ribs."),
  e("seated-row", "Seated cable row", "Back", "Cable machine", "Pull the handle to your stomach, squeeze shoulder blades."),
  e("pull-up", "Pull-up", "Back", "Bodyweight", "Hang with straight arms, pull until chin clears the bar."),
  e("ohp", "Overhead press", "Shoulders", "Barbell", "Press the bar from shoulders to overhead, ribs down."),
  e("lateral-raise", "Lateral raise", "Shoulders", "Dumbbells", "Raise arms out to the sides to shoulder height."),
  e("db-shoulder-press", "Dumbbell shoulder press", "Shoulders", "Dumbbells", "Press dumbbells overhead from ear level."),
  e("barbell-curl", "Barbell curl", "Arms", "Barbell", "Curl the bar up without swinging your body."),
  e("db-curl", "Dumbbell curl", "Arms", "Dumbbells", "Curl with palms up, lower slowly."),
  e("triceps-pushdown", "Triceps pushdown", "Arms", "Cable machine", "Elbows pinned to your sides, push the handle down."),
  e("squat", "Back squat", "Legs", "Barbell", "Sit down between your hips to at least parallel, drive up."),
  e("leg-press", "Leg press", "Legs", "Machine", "Lower the sled until knees are about 90 degrees, press back."),
  e("goblet-squat", "Goblet squat", "Legs", "Dumbbells", "Hold one dumbbell at your chest and squat."),
  e("leg-curl", "Leg curl", "Legs", "Machine", "Curl the pad toward your glutes, lower slowly."),
  e("rdl", "Romanian deadlift", "Glutes", "Barbell", "Push hips back with soft knees, bar close to legs."),
  e("hip-thrust", "Hip thrust", "Glutes", "Barbell", "Upper back on a bench, drive hips up, pause at the top."),
  e("plank", "Plank", "Core", "Bodyweight", "Hold a straight line on forearms and toes. Reps = seconds."),
  e("cable-crunch", "Cable crunch", "Core", "Cable machine", "Kneel and crunch your ribs toward your hips."),
];

const item = (exerciseId: string, sets: number, repsMin: number, repsMax: number) => ({
  exerciseId,
  sets,
  repsMin,
  repsMax,
});

export const SEED_PROGRAMS: Program[] = [
  {
    id: "starter-ppl",
    name: "Starter push / pull / legs",
    description:
      "Three days that repeat. Train 3 to 6 times a week; the app always serves the next day in line.",
    days: [
      {
        name: "Push",
        items: [
          item("bench-press", 3, 6, 10),
          item("incline-db-press", 3, 8, 12),
          item("ohp", 3, 6, 10),
          item("lateral-raise", 3, 12, 15),
          item("triceps-pushdown", 3, 10, 15),
        ],
      },
      {
        name: "Pull",
        items: [
          item("lat-pulldown", 3, 8, 12),
          item("barbell-row", 3, 6, 10),
          item("seated-row", 3, 10, 12),
          item("barbell-curl", 3, 8, 12),
          item("cable-crunch", 3, 10, 15),
        ],
      },
      {
        name: "Legs",
        items: [
          item("squat", 3, 6, 10),
          item("rdl", 3, 8, 12),
          item("leg-press", 3, 10, 15),
          item("leg-curl", 3, 10, 15),
          item("plank", 3, 30, 60),
        ],
      },
    ],
  },
];
