import type { ResumeDocument, WizardState } from "@/types/resume";

export const WIZARD_CONTENT_STEP_COUNT = 8;
export const WIZARD_COMPLETION_STEP = WIZARD_CONTENT_STEP_COUNT;

export function createWizardState(overrides: Partial<WizardState> = {}): WizardState {
  return {
    version: 1,
    step: 0,
    panel: 0,
    completed: false,
    noExperience: false,
    selectedExtras: [],
    photoPreference: "undecided",
    ...overrides,
  };
}

export function startWizard(document: ResumeDocument): ResumeDocument {
  return {
    ...document,
    wizard: document.wizard ?? createWizardState(),
  };
}

export function setWizardPosition(
  document: ResumeDocument,
  step: number,
  panel = 0,
): ResumeDocument {
  const wizard = document.wizard ?? createWizardState();
  const boundedStep = Math.min(WIZARD_COMPLETION_STEP, Math.max(0, step));
  return {
    ...document,
    wizard: {
      ...wizard,
      step: boundedStep,
      panel: Math.max(0, panel),
      completed: boundedStep === WIZARD_COMPLETION_STEP,
    },
  };
}

export function advanceWizard(document: ResumeDocument): ResumeDocument {
  const step = document.wizard?.step ?? 0;
  return setWizardPosition(document, step + 1);
}

export function retreatWizard(document: ResumeDocument): ResumeDocument {
  const step = document.wizard?.step ?? 0;
  return setWizardPosition(document, step - 1);
}

