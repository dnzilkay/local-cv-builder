import { getTimelineItems, getWizardBlock } from "@/lib/wizard-document";
import { normalizeText } from "@/lib/text";
import type { ResumeDocument } from "@/types/resume";

export type SummaryGuidance = {
  role: string;
  skills: string[];
  result: string;
  suggestion: string;
};

/**
 * Sihirbazda daha önce girilen bilgileri özet adımı için kısa, gerçek veri
 * noktalarına dönüştürür. Ölçü içeren sonuçlar soyut maddelerden önce gelir.
 */
export function buildSummaryGuidance(document: ResumeDocument): SummaryGuidance {
  const role = document.targetRole.trim() || document.header.headline.trim();
  const skillsBlock = getWizardBlock(document, "skills");
  const seen = new Set<string>();
  const skills = skillsBlock?.content.kind === "tags"
    ? skillsBlock.content.groups.flatMap((group) => group.tags).filter((skill) => {
      const normalized = normalizeText(skill);
      if (!normalized || seen.has(normalized)) return false;
      seen.add(normalized);
      return true;
    }).slice(0, 2)
    : [];
  const highlights = getTimelineItems(document, "experience")
    .flatMap((item) => item.highlights)
    .map((highlight) => highlight.trim().replace(/\s+/g, " "))
    .filter(Boolean);
  const result = highlights.find((highlight) => /\d|%/.test(highlight)) ?? highlights[0] ?? "";

  return {
    role,
    skills,
    result,
    suggestion: buildSuggestion(document.locale, role, skills, result),
  };
}

function buildSuggestion(
  locale: ResumeDocument["locale"],
  role: string,
  skills: string[],
  result: string,
) {
  const skillText = joinSkills(skills, locale);
  const intro = locale === "tr"
    ? role && skillText
      ? `${role} olarak ${skillText} alanlarında deneyimliyim.`
      : role
        ? `${role} olarak sonuç odaklı çalışmalar yürütüyorum.`
        : skillText
          ? `${skillText} alanlarında deneyimliyim.`
          : ""
    : role && skillText
      ? `I am a ${role} with experience in ${skillText}.`
      : role
        ? `I am a results-oriented ${role}.`
        : skillText
          ? `I have experience in ${skillText}.`
          : "";
  return [intro, sentence(result)].filter(Boolean).join(" ");
}

function joinSkills(skills: string[], locale: ResumeDocument["locale"]) {
  if (skills.length < 2) return skills[0] ?? "";
  return `${skills[0]} ${locale === "tr" ? "ve" : "and"} ${skills[1]}`;
}

function sentence(value: string) {
  if (!value) return "";
  return /[.!?]$/.test(value) ? value : `${value}.`;
}
