/**
 * Canonical Progress Calculation Helper
 * Ensures 100% mathematical consistency between Client Portal and Admin Console.
 */

export interface ComputedProgress {
  overallProgress: number;
  completedStages: number;
  totalStages: number;
  currentStageIndex: number;
}

export function computeProjectProgress(
  milestones?: { status?: string; progress?: number }[] | null
): ComputedProgress {
  const safeMilestones = milestones && milestones.length > 0 ? milestones : [];
  const totalStages = safeMilestones.length || 6;
  const completedStages = safeMilestones.filter((m) => m.status === "completed").length;

  const totalProgress = safeMilestones.reduce((acc, curr) => acc + (Number(curr.progress) || 0), 0);
  const overallProgress = safeMilestones.length > 0 ? Math.round(totalProgress / safeMilestones.length) : 0;

  let currentStageIndex = safeMilestones.findIndex((m) => m.status === "in_progress");
  if (currentStageIndex === -1) {
    currentStageIndex = completedStages < totalStages ? completedStages : Math.max(0, totalStages - 1);
  }

  return {
    overallProgress: Math.min(100, Math.max(0, overallProgress)),
    completedStages,
    totalStages,
    currentStageIndex,
  };
}
