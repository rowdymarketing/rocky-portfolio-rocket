"use client";

import React, { useState } from "react";
import { Check } from "lucide-react";
import styles from "./strength-workout-tracker.module.css";

type Exercise = {
  id: string;
  circuit: string;
  name: string;
  muscleGroup: string;
  movement: string;
  reps: string;
  sets: number | string;
  notes: string;
};

type DayPlan = {
  title: string;
  subtitle: string;
  exercises: Exercise[];
  timeBreakdown: string;
};

type WorkoutData = Record<string, DayPlan>;

const StrengthWorkoutTracker = () => {
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [completedExercises, setCompletedExercises] = useState<
    Record<string, boolean>
  >({});

  const workoutData: WorkoutData = {
    wednesday: {
      title: "Wednesday: Upper-Dominant + Bilateral Lower",
      subtitle: "Upper focus with bilateral lower work",
      exercises: [
        {
          id: "wed-a1",
          circuit: "A",
          name: "Dumbbell Floor Press",
          muscleGroup: "Chest/Shoulders",
          movement: "Horizontal Press",
          reps: "8–10",
          sets: 4,
          notes: "Flat bench or floor; controlled tempo",
        },
        {
          id: "wed-a2",
          circuit: "A",
          name: "Goblet Box Squat",
          muscleGroup: "Quads/Lower Body",
          movement: "Bilateral Lower",
          reps: "10–12",
          sets: 4,
          notes: 'Use dumbbell or kettlebell; 20–24" box',
        },
        {
          id: "wed-b1",
          circuit: "B",
          name: "Dumbbell Rows",
          muscleGroup: "Back/Lats",
          movement: "Horizontal Pull",
          reps: "10–12",
          sets: 3,
          notes: "Single-arm supported row; alternate sides",
        },
        {
          id: "wed-b2",
          circuit: "B",
          name: "Dumbbell Lateral Raise",
          muscleGroup: "Shoulders",
          movement: "Isolation/Conditioning",
          reps: "12–15",
          sets: 3,
          notes: "High rep, controlled; light-moderate weight",
        },
        {
          id: "wed-c",
          circuit: "C",
          name: "Sled Push or Sandbag Carry Finisher",
          muscleGroup: "Full Body/Conditioning",
          movement: "Metabolic",
          reps: "45–60 sec",
          sets: "2–3",
          notes: "30–45 sec rest between rounds",
        },
      ],
      timeBreakdown: "Circuits A & B ≈ 22 min | Finisher ≈ 5–7 min",
    },
    friday: {
      title: "Friday: Lower-Dominant + Pulling/Core",
      subtitle: "Lower focus with upper conditioning",
      exercises: [
        {
          id: "fri-a1",
          circuit: "A",
          name: "Hex Bar Deadlift or KB Front Squat Variation",
          muscleGroup: "Posterior Chain/Quads",
          movement: "Bilateral Power Lift",
          reps: "6–8",
          sets: 4,
          notes: "Heavy focus; explosive but controlled",
        },
        {
          id: "fri-a2",
          circuit: "A",
          name: "Single-Leg Dumbbell RDL",
          muscleGroup: "Glutes/Hamstrings/Balance",
          movement: "Single-Leg Hinge",
          reps: "8–10/leg",
          sets: 4,
          notes: "Alternating legs; emphasize hip hinge",
        },
        {
          id: "fri-b1",
          circuit: "B",
          name: "Dumbbell Incline Press",
          muscleGroup: "Chest/Front Delts",
          movement: "Incline Press",
          reps: "10–12",
          sets: 3,
          notes: "Use slant board; lighter than floor press",
        },
        {
          id: "fri-b2",
          circuit: "B",
          name: "Single-Leg Lateral Lunge or Lateral Box Step Down",
          muscleGroup: "Adductors/Glutes/Stability",
          movement: "Single-Leg Lateral",
          reps: "10–12/leg",
          sets: 3,
          notes: "Slant board or box; explosive without load",
        },
        {
          id: "fri-c",
          circuit: "C",
          name: "Medicine Ball Slam or Burpee Variation Finisher",
          muscleGroup: "Full Body/Core/Conditioning",
          movement: "Metabolic/Power",
          reps: "8–10 reps",
          sets: 3,
          notes: "30 sec work / 30 sec rest",
        },
      ],
      timeBreakdown: "Circuits A & B ≈ 22 min | Finisher ≈ 5–7 min",
    },
  };

  const toggleExercise = (id: string) => {
    setCompletedExercises((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const groupByCircuit = (exercises: Exercise[]) => {
    const groups: Record<string, Exercise[]> = {};
    exercises.forEach((exercise) => {
      if (!groups[exercise.circuit]) {
        groups[exercise.circuit] = [];
      }
      groups[exercise.circuit].push(exercise);
    });
    return groups;
  };

  if (!selectedDay) {
    return (
      <div className={styles.tracker}>
        <h1 className={styles.heading}>Strength Workout Tracker</h1>
        <div className={styles.dayPicker}>
          {Object.entries(workoutData).map(([key, day]) => (
            <button
              key={key}
              className={styles.dayCard}
              onClick={() => setSelectedDay(key)}
            >
              <div className={styles.dayCardTitle}>{day.title}</div>
              <div className={styles.dayCardSubtitle}>{day.subtitle}</div>
            </button>
          ))}
        </div>
      </div>
    );
  }

  const day = workoutData[selectedDay];
  const circuits = groupByCircuit(day.exercises);
  const totalCount = day.exercises.length;
  const completedCount = day.exercises.filter(
    (exercise) => completedExercises[exercise.id],
  ).length;

  return (
    <div className={styles.tracker}>
      <button
        className={styles.backButton}
        onClick={() => setSelectedDay(null)}
      >
        ← Back to days
      </button>

      <h1 className={styles.heading}>{day.title}</h1>
      <p className={styles.subtitle}>{day.subtitle}</p>
      <p className={styles.progress}>
        {completedCount} / {totalCount} exercises completed
      </p>

      {Object.entries(circuits).map(([circuit, exercises]) => (
        <div key={circuit} className={styles.circuit}>
          <h2 className={styles.circuitTitle}>Circuit {circuit}</h2>
          {exercises.map((exercise) => {
            const isDone = !!completedExercises[exercise.id];
            return (
              <div
                key={exercise.id}
                className={`${styles.exercise} ${
                  isDone ? styles.exerciseDone : ""
                }`}
                onClick={() => toggleExercise(exercise.id)}
              >
                <div className={styles.checkbox}>
                  {isDone && <Check size={16} />}
                </div>
                <div className={styles.exerciseDetails}>
                  <div className={styles.exerciseName}>{exercise.name}</div>
                  <div className={styles.exerciseMeta}>
                    {exercise.muscleGroup} · {exercise.movement}
                  </div>
                  <div className={styles.exerciseSetsReps}>
                    {exercise.sets} sets × {exercise.reps}
                  </div>
                  <div className={styles.exerciseNotes}>{exercise.notes}</div>
                </div>
              </div>
            );
          })}
        </div>
      ))}

      <p className={styles.timeBreakdown}>{day.timeBreakdown}</p>
    </div>
  );
};

export default StrengthWorkoutTracker;
