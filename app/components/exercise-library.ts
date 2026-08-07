export type SlotCategory =
  | "lower-power-heavy"
  | "lower-moderate"
  | "single-leg-hinge"
  | "upper-press-heavy"
  | "upper-press-incline"
  | "upper-pull"
  | "shoulder-isolation"
  | "single-leg-lateral"
  | "finisher-carry-push"
  | "finisher-power-core";

export type LibraryExercise = {
  id: string;
  name: string;
  category: SlotCategory;
  muscleGroup: string;
  movement: string;
  reps: string;
  sets: number | string;
  notes: string;
  cyclingBenefits: string[];
};

export type WorkoutExercise = LibraryExercise & {
  instanceId: string;
  circuit: string;
};

export type DaySlot = {
  id: string;
  circuit: string;
  category: SlotCategory;
};

export type DayTemplate = {
  key: string;
  title: string;
  subtitle: string;
  slots: DaySlot[];
  timeBreakdown: string;
};

// Trusted pool of cyclist-approved strength exercises. Each entry is tagged
// with the specific cycling performance benefit it's proven to support
// (pedaling force, climbing power, injury prevention, etc.) so every
// generated workout stays within vetted, sport-relevant movements.
export const EXERCISE_LIBRARY: LibraryExercise[] = [
  // lower-power-heavy: 6-8 reps, 4 sets
  {
    id: "hex-bar-deadlift",
    name: "Hex Bar Deadlift",
    category: "lower-power-heavy",
    muscleGroup: "Posterior Chain/Quads",
    movement: "Bilateral Power Lift",
    reps: "6–8",
    sets: 4,
    notes: "Heavy focus; explosive but controlled",
    cyclingBenefits: ["Peak pedaling force", "Sprint power"],
  },
  {
    id: "kb-front-squat",
    name: "Kettlebell Front Squat",
    category: "lower-power-heavy",
    muscleGroup: "Quads/Glutes",
    movement: "Bilateral Power Lift",
    reps: "6–8",
    sets: 4,
    notes: "Elbows high, upright torso",
    cyclingBenefits: ["Climbing power", "Force at low cadence"],
  },
  {
    id: "barbell-back-squat",
    name: "Barbell Back Squat",
    category: "lower-power-heavy",
    muscleGroup: "Quads/Glutes",
    movement: "Bilateral Power Lift",
    reps: "6–8",
    sets: 4,
    notes: "Full depth, controlled descent",
    cyclingBenefits: ["Peak pedaling force", "Climbing power"],
  },

  // lower-moderate: 10-12 reps, 4 sets
  {
    id: "goblet-box-squat",
    name: "Goblet Box Squat",
    category: "lower-moderate",
    muscleGroup: "Quads/Lower Body",
    movement: "Bilateral Lower",
    reps: "10–12",
    sets: 4,
    notes: 'Use dumbbell or kettlebell; 20–24" box',
    cyclingBenefits: ["Muscular endurance for long climbs", "Knee tracking/injury prevention"],
  },
  {
    id: "db-front-rack-squat",
    name: "Dumbbell Front Rack Squat",
    category: "lower-moderate",
    muscleGroup: "Quads/Core",
    movement: "Bilateral Lower",
    reps: "10–12",
    sets: 4,
    notes: "Hold dumbbells at shoulders",
    cyclingBenefits: ["Muscular endurance for long climbs", "Core-to-leg power transfer"],
  },
  {
    id: "walking-lunge",
    name: "Dumbbell Walking Lunge",
    category: "lower-moderate",
    muscleGroup: "Quads/Glutes",
    movement: "Bilateral Lower",
    reps: "10–12/leg",
    sets: 4,
    notes: "Controlled step, upright torso",
    cyclingBenefits: ["Pedal stroke symmetry", "Muscular endurance for long climbs"],
  },

  // single-leg-hinge: 8-10/leg, 4 sets
  {
    id: "single-leg-rdl",
    name: "Single-Leg Dumbbell RDL",
    category: "single-leg-hinge",
    muscleGroup: "Glutes/Hamstrings/Balance",
    movement: "Single-Leg Hinge",
    reps: "8–10/leg",
    sets: 4,
    notes: "Alternating legs; emphasize hip hinge",
    cyclingBenefits: ["Corrects left/right power imbalance", "Hamstring strength for the pedal upstroke"],
  },
  {
    id: "b-stance-rdl",
    name: "B-Stance Dumbbell RDL",
    category: "single-leg-hinge",
    muscleGroup: "Glutes/Hamstrings",
    movement: "Single-Leg Hinge",
    reps: "8–10/leg",
    sets: 4,
    notes: "Rear foot kickstand for balance assist",
    cyclingBenefits: ["Corrects left/right power imbalance", "Glute activation for climbing torque"],
  },
  {
    id: "single-leg-glute-bridge",
    name: "Single-Leg Glute Bridge",
    category: "single-leg-hinge",
    muscleGroup: "Glutes/Hamstrings",
    movement: "Single-Leg Hinge",
    reps: "8–10/leg",
    sets: 4,
    notes: "Squeeze glute at top, avoid hip rotation",
    cyclingBenefits: ["Glute activation for climbing torque", "Corrects left/right power imbalance"],
  },

  // upper-press-heavy: 8-10 reps, 4 sets
  {
    id: "db-floor-press",
    name: "Dumbbell Floor Press",
    category: "upper-press-heavy",
    muscleGroup: "Chest/Shoulders",
    movement: "Horizontal Press",
    reps: "8–10",
    sets: 4,
    notes: "Flat bench or floor; controlled tempo",
    cyclingBenefits: ["Upper-body stability for out-of-saddle efforts"],
  },
  {
    id: "flat-bench-press",
    name: "Dumbbell Flat Bench Press",
    category: "upper-press-heavy",
    muscleGroup: "Chest/Shoulders",
    movement: "Horizontal Press",
    reps: "8–10",
    sets: 4,
    notes: "Full range of motion, controlled tempo",
    cyclingBenefits: ["Upper-body stability for out-of-saddle efforts"],
  },
  {
    id: "pushup-weighted",
    name: "Weighted Push-Up",
    category: "upper-press-heavy",
    muscleGroup: "Chest/Shoulders/Core",
    movement: "Horizontal Press",
    reps: "8–10",
    sets: 4,
    notes: "Plate on back; brace core throughout",
    cyclingBenefits: ["Upper-body stability for out-of-saddle efforts", "Core bracing for power transfer"],
  },

  // upper-press-incline: 10-12 reps, 3 sets
  {
    id: "db-incline-press",
    name: "Dumbbell Incline Press",
    category: "upper-press-incline",
    muscleGroup: "Chest/Front Delts",
    movement: "Incline Press",
    reps: "10–12",
    sets: 3,
    notes: "Use slant board; lighter than floor press",
    cyclingBenefits: ["Shoulder/arm endurance for aero and hoods position"],
  },
  {
    id: "landmine-press",
    name: "Single-Arm Landmine Press",
    category: "upper-press-incline",
    muscleGroup: "Shoulders/Chest/Core",
    movement: "Incline Press",
    reps: "10–12/side",
    sets: 3,
    notes: "Brace core, avoid rotating trunk",
    cyclingBenefits: ["Shoulder/arm endurance for aero and hoods position", "Anti-rotation core stability"],
  },

  // upper-pull: 10-12 reps, 3 sets
  {
    id: "db-single-arm-row",
    name: "Single-Arm Dumbbell Row",
    category: "upper-pull",
    muscleGroup: "Back/Lats",
    movement: "Horizontal Pull",
    reps: "10–12",
    sets: 3,
    notes: "Single-arm supported row; alternate sides",
    cyclingBenefits: ["Postural endurance in the drops/aero position"],
  },
  {
    id: "inverted-row",
    name: "Inverted Row",
    category: "upper-pull",
    muscleGroup: "Back/Lats",
    movement: "Horizontal Pull",
    reps: "10–12",
    sets: 3,
    notes: "Body straight, squeeze shoulder blades",
    cyclingBenefits: ["Postural endurance in the drops/aero position", "Counters rounded-shoulder cycling posture"],
  },
  {
    id: "band-face-pull",
    name: "Band Face Pull",
    category: "upper-pull",
    muscleGroup: "Rear Delts/Upper Back",
    movement: "Horizontal Pull",
    reps: "12–15",
    sets: 3,
    notes: "Pull to face height, elbows high",
    cyclingBenefits: ["Counters rounded-shoulder cycling posture", "Neck/shoulder injury prevention"],
  },

  // shoulder-isolation: 12-15 reps, 3 sets
  {
    id: "db-lateral-raise",
    name: "Dumbbell Lateral Raise",
    category: "shoulder-isolation",
    muscleGroup: "Shoulders",
    movement: "Isolation/Conditioning",
    reps: "12–15",
    sets: 3,
    notes: "High rep, controlled; light-moderate weight",
    cyclingBenefits: ["Shoulder stability for long rides on the hoods"],
  },
  {
    id: "db-rear-delt-fly",
    name: "Dumbbell Rear Delt Fly",
    category: "shoulder-isolation",
    muscleGroup: "Rear Delts",
    movement: "Isolation/Conditioning",
    reps: "12–15",
    sets: 3,
    notes: "Hinge forward, light weight, controlled",
    cyclingBenefits: ["Counters rounded-shoulder cycling posture", "Shoulder stability for long rides on the hoods"],
  },

  // single-leg-lateral: 10-12/leg, 3 sets
  {
    id: "lateral-lunge",
    name: "Single-Leg Lateral Lunge",
    category: "single-leg-lateral",
    muscleGroup: "Adductors/Glutes/Stability",
    movement: "Single-Leg Lateral",
    reps: "10–12/leg",
    sets: 3,
    notes: "Slant board or box; explosive without load",
    cyclingBenefits: ["Hip stability for out-of-saddle sprinting", "Knee tracking/injury prevention"],
  },
  {
    id: "lateral-box-step-down",
    name: "Lateral Box Step Down",
    category: "single-leg-lateral",
    muscleGroup: "Adductors/Glutes/Stability",
    movement: "Single-Leg Lateral",
    reps: "10–12/leg",
    sets: 3,
    notes: "Slow eccentric control on the way down",
    cyclingBenefits: ["Knee tracking/injury prevention", "Hip stability for out-of-saddle sprinting"],
  },
  {
    id: "cossack-squat",
    name: "Cossack Squat",
    category: "single-leg-lateral",
    muscleGroup: "Adductors/Glutes/Hips",
    movement: "Single-Leg Lateral",
    reps: "10–12/leg",
    sets: 3,
    notes: "Bodyweight or light goblet load",
    cyclingBenefits: ["Hip mobility for aero position", "Hip stability for out-of-saddle sprinting"],
  },

  // finisher-carry-push: 45-60 sec, 2-3 rounds
  {
    id: "sled-push",
    name: "Sled Push",
    category: "finisher-carry-push",
    muscleGroup: "Full Body/Conditioning",
    movement: "Metabolic",
    reps: "45–60 sec",
    sets: "2–3",
    notes: "30–45 sec rest between rounds",
    cyclingBenefits: ["Anaerobic capacity", "Sprint finish power"],
  },
  {
    id: "sandbag-carry",
    name: "Sandbag Carry",
    category: "finisher-carry-push",
    muscleGroup: "Full Body/Conditioning",
    movement: "Metabolic",
    reps: "45–60 sec",
    sets: "2–3",
    notes: "30–45 sec rest between rounds",
    cyclingBenefits: ["Anaerobic capacity", "Core/grip endurance"],
  },

  // finisher-power-core: 8-10 reps or 30/30, 3 rounds
  {
    id: "med-ball-slam",
    name: "Medicine Ball Slam",
    category: "finisher-power-core",
    muscleGroup: "Full Body/Core/Conditioning",
    movement: "Metabolic/Power",
    reps: "8–10 reps",
    sets: 3,
    notes: "30 sec work / 30 sec rest",
    cyclingBenefits: ["Anaerobic capacity", "Sprint finish power"],
  },
  {
    id: "burpee",
    name: "Burpee",
    category: "finisher-power-core",
    muscleGroup: "Full Body/Core/Conditioning",
    movement: "Metabolic/Power",
    reps: "8–10 reps",
    sets: 3,
    notes: "30 sec work / 30 sec rest",
    cyclingBenefits: ["Anaerobic capacity", "VO2max conditioning"],
  },
];

export const DAY_TEMPLATES: DayTemplate[] = [
  {
    key: "wednesday",
    title: "Wednesday: Upper-Dominant + Bilateral Lower",
    subtitle: "Upper focus with bilateral lower work",
    timeBreakdown: "Circuits A & B ≈ 22 min | Finisher ≈ 5–7 min",
    slots: [
      { id: "wed-a1", circuit: "A", category: "upper-press-heavy" },
      { id: "wed-a2", circuit: "A", category: "lower-moderate" },
      { id: "wed-b1", circuit: "B", category: "upper-pull" },
      { id: "wed-b2", circuit: "B", category: "shoulder-isolation" },
      { id: "wed-c", circuit: "C", category: "finisher-carry-push" },
    ],
  },
  {
    key: "friday",
    title: "Friday: Lower-Dominant + Pulling/Core",
    subtitle: "Lower focus with upper conditioning",
    timeBreakdown: "Circuits A & B ≈ 22 min | Finisher ≈ 5–7 min",
    slots: [
      { id: "fri-a1", circuit: "A", category: "lower-power-heavy" },
      { id: "fri-a2", circuit: "A", category: "single-leg-hinge" },
      { id: "fri-b1", circuit: "B", category: "upper-press-incline" },
      { id: "fri-b2", circuit: "B", category: "single-leg-lateral" },
      { id: "fri-c", circuit: "C", category: "finisher-power-core" },
    ],
  },
];

const pickRandom = <T,>(items: T[]): T =>
  items[Math.floor(Math.random() * items.length)];

export const generateDayWorkout = (template: DayTemplate): WorkoutExercise[] =>
  template.slots.map((slot) => {
    const options = EXERCISE_LIBRARY.filter(
      (exercise) => exercise.category === slot.category,
    );
    const chosen = pickRandom(options);
    return {
      ...chosen,
      instanceId: `${slot.id}-${chosen.id}`,
      circuit: slot.circuit,
    };
  });
