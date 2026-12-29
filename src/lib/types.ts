export type Muscle =
  | "Chest"
  | "Back"
  | "Shoulders"
  | "Arms"
  | "Legs"
  | "Glutes"
  | "Core";

export const MUSCLES: Muscle[] = [
  "Chest",
  "Back",
  "Shoulders",
  "Arms",
  "Legs",
  "Glutes",
  "Core",
];

export interface Exercise {
  id: string;
  name: string;
  muscle: Muscle;
  equipment: string;
  /** YouTube link or a direct video file URL. Added by the app owner. */
  videoUrl?: string;
  instructions?: string;
}

export interface ProgramItem {
  exerciseId: string;
  sets: number;
  repsMin: number;
  repsMax: number;
}

export interface ProgramDay {
  name: string;
  items: ProgramItem[];
}

export interface Program {
  id: string;
  name: string;
  description: string;
  days: ProgramDay[];
}

export interface LoggedSet {
  weight: number;
  reps: number;
  done: boolean;
}

export interface LoggedExercise {
  exerciseId: string;
  repsMin: number;
  repsMax: number;
  note: string;
  sets: LoggedSet[];
}

export interface WorkoutLog {
  id: string;
  date: string; // ISO
  programId: string;
  dayIndex: number;
  dayName: string;
  entries: LoggedExercise[];
}

export interface BodyEntry {
  date: string; // YYYY-MM-DD
  weightKg: number;
}

export interface Profile {
  sex: "male" | "female";
  age: number;
  heightCm: number;
  weightKg: number;
  activity: "light" | "moderate" | "high";
  goal: "lose" | "maintain" | "gain";
  diet: "nonveg" | "veg" | "vegan";
  cuisine: "any" | "indian" | "western";
  budget: boolean;
}

export type MealSlot = "breakfast" | "lunch" | "dinner" | "snack";

export interface PlannedMeal {
  mealId: string;
  mult: number;
}

export interface MealPlan {
  days: Record<MealSlot, PlannedMeal>[];
}

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}
