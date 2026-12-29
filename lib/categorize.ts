import type { Category } from "./config";

/** Best guess from the title. Order matters: the first match wins. */
export function categorize(title: string): Category {
  if (/student|scholar|study|exchange program|\blab\b|gsp|canva|claim|how to make ppt/i.test(title)) return "education";
  if (/job|lpa|intern|placement|placed|salary|hackathon|\bsih\b|startup|earn/i.test(title)) return "career";
  if (/git|vs ?code|c\+\+|\bai\b|gemini|chatgpt|npm|docker|aws|ssh|seo|dsa|recursion|coding|coder|copilot|prompt|website|payment|captcha|repo\b|domain/i.test(title)) return "engineering";
  return "growth";
}
