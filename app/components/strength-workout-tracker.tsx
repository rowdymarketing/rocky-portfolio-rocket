"use client";

import React, { useState } from "react";
import { Check, Shuffle } from "lucide-react";
import styles from "./strength-workout-tracker.module.css";
import {
  DAY_TEMPLATES,
  WorkoutExercise,
  generateDayWorkout,
} from "./exercise-library";

const initialWorkouts = (): Record<string, WorkoutExercise[]> =>
  Object.fromEntries(
    DAY_TEMPLATES.map((template) => [
      template.key,
      generateDayWorkout(template),
    ]),
  );

const StrengthWorkoutTracker = () => {
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [completedExercises, setCompletedExercises] = useState<
    Record<string, boolean>
  >({});
  const [dayWorkouts, setDayWorkouts] =
    useState<Record<string, WorkoutExercise[]>>(initialWorkouts);

  const toggleExercise = (instanceId: string) => {
    setCompletedExercises((prev) => ({
      ...prev,
      [instanceId]: !prev[instanceId],
    }));
  };

  const shuffleDay = (key: string) => {
    const template = DAY_TEMPLATES.find((t) => t.key === key);
    if (!template) return;
    setDayWorkouts((prev) => ({
      ...prev,
      [key]: generateDayWorkout(template),
    }));
  };

  const groupByCircuit = (exercises: WorkoutExercise[]) => {
    const groups: Record<string, WorkoutExercise[]> = {};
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
          {DAY_TEMPLATES.map((template) => (
            <button
              key={template.key}
              className={styles.dayCard}
              onClick={() => setSelectedDay(template.key)}
            >
              <div className={styles.dayCardTitle}>{template.title}</div>
              <div className={styles.dayCardSubtitle}>
                {template.subtitle}
              </div>
            </button>
          ))}
        </div>
      </div>
    );
  }

  const template = DAY_TEMPLATES.find((t) => t.key === selectedDay)!;
  const exercises = dayWorkouts[selectedDay];
  const circuits = groupByCircuit(exercises);
  const totalCount = exercises.length;
  const completedCount = exercises.filter(
    (exercise) => completedExercises[exercise.instanceId],
  ).length;

  return (
    <div className={styles.tracker}>
      <button
        className={styles.backButton}
        onClick={() => setSelectedDay(null)}
      >
        ← Back to days
      </button>

      <div className={styles.headerRow}>
        <div>
          <h1 className={styles.heading}>{template.title}</h1>
          <p className={styles.subtitle}>{template.subtitle}</p>
        </div>
        <button
          className={styles.shuffleButton}
          onClick={() => shuffleDay(selectedDay)}
        >
          <Shuffle size={14} />
          Shuffle exercises
        </button>
      </div>

      <p className={styles.progress}>
        {completedCount} / {totalCount} exercises completed
      </p>

      {Object.entries(circuits).map(([circuit, circuitExercises]) => (
        <div key={circuit} className={styles.circuit}>
          <h2 className={styles.circuitTitle}>Circuit {circuit}</h2>
          {circuitExercises.map((exercise) => {
            const isDone = !!completedExercises[exercise.instanceId];
            return (
              <div
                key={exercise.instanceId}
                className={`${styles.exercise} ${
                  isDone ? styles.exerciseDone : ""
                }`}
                onClick={() => toggleExercise(exercise.instanceId)}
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
                  <div className={styles.cyclingBenefits}>
                    {exercise.cyclingBenefits.map((benefit) => (
                      <span key={benefit} className={styles.benefitTag}>
                        {benefit}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ))}

      <p className={styles.timeBreakdown}>{template.timeBreakdown}</p>
    </div>
  );
};

export default StrengthWorkoutTracker;
