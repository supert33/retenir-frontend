import { executeStudyPackPipeline, saveArtifact } from "@/lib/api";
import type { PipelineStep, StudySession } from "@/lib/types";

type StudyPackRunnerDeps = {
  noteId: string;
  setPipelineSteps: (steps: PipelineStep[]) => void;
  pushAgentMessage: (message: { id: string; type: "info" | "success" | "warning" | "error" | "progress"; text: string; timestamp: string; dismissable?: boolean }) => void;
  upsertStudySession: (session: StudySession) => void;
  addPipelineOutput: (card: { id: string; kind: "summary" | "quiz" | "review"; title: string; description: string; targetView?: "editor" | "quiz" | "planner"; targetId?: string }) => void;
};

export async function runStudyPackPipeline(deps: StudyPackRunnerDeps) {
  const initialSteps: PipelineStep[] = [
    { id: "summarize", label: "Build structured summary", icon: "structure", status: "running" },
    { id: "quiz", label: "Generate quiz", icon: "quiz", status: "pending" },
    { id: "schedule", label: "Schedule review", icon: "schedule", status: "pending" },
  ];
  deps.setPipelineSteps(initialSteps);

  let result;
  try {
    result = await executeStudyPackPipeline(deps.noteId);
  } catch (error) {
    const failedSteps: PipelineStep[] = [
      { ...initialSteps[0], status: "error" },
      { ...initialSteps[1], status: "error" },
      { ...initialSteps[2], status: "error" },
    ];
    deps.setPipelineSteps(failedSteps);
    throw error;
  }
  deps.setPipelineSteps(result.pipeline.steps);

  const summary = result.pipeline.outputs.summary;
  const quiz = result.pipeline.outputs.quiz;
  const reviewSession = result.pipeline.outputs.review_session;

  if (summary) {
    deps.addPipelineOutput({
      id: `summary-${deps.noteId}`,
      kind: "summary",
      title: "Study summary ready",
      description: summary.split("\n").slice(0, 2).join(" ").slice(0, 120),
      targetView: "editor",
      targetId: deps.noteId,
    });
  }

  if (quiz) {
    try {
      await saveArtifact({
        type: "quiz",
        title: quiz.title || "Study Pack Quiz",
        content: {
          questions: quiz.questions || [],
          source_note_ids: [deps.noteId],
        },
        source_task: null
      });
    } catch (e) {
      console.error("Failed to save study pack quiz artifact", e);
    }

    deps.pushAgentMessage({
      id: crypto.randomUUID(),
      type: "success",
      text: `Quiz ready — ${quiz.question_count} questions from this note`,
      timestamp: new Date().toISOString(),
    });
    deps.addPipelineOutput({
      id: `quiz-${quiz.id || deps.noteId}`,
      kind: "quiz",
      title: quiz.title,
      description: `${quiz.question_count} questions generated`,
      targetView: "quiz",
      targetId: quiz.id,
    });
  }

  if (reviewSession) {
    deps.upsertStudySession(reviewSession);
    deps.pushAgentMessage({
      id: crypto.randomUUID(),
      type: "success",
      text: `Review scheduled — ${reviewSession.topic}`,
      timestamp: new Date().toISOString(),
    });
    deps.addPipelineOutput({
      id: `review-${reviewSession.id || deps.noteId}`,
      kind: "review",
      title: "Review scheduled",
      description: `${reviewSession.subject} · ${reviewSession.topic}`,
      targetView: "planner",
      targetId: reviewSession.id,
    });
  }

  return result;
}