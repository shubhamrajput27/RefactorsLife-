export const CHANNEL = {
  id: "UCa3HtjxdgTmO2qruD4sEHdg",
  url: "https://www.youtube.com/@RefactorsLife",
  subscribe: "https://www.youtube.com/@RefactorsLife?sub_confirmation=1",
  instagram: "https://www.instagram.com/refactorslife",
  telegram: "https://t.me/refactorslife",
  github: "https://github.com/Aditya1156",
};

export const SESSION_MINUTES = 30;
/** Earliest a slot can be booked, and latest it can be changed or cancelled. */
export const NOTICE_HOURS = 12;
export const DAYS_AHEAD = 14;

export const SESSION_TYPES = {
  career: { label: "Career and placement", hint: "Internships, job search, offers, next steps" },
  resume: { label: "Resume review", hint: "Go through your resume line by line" },
  dsa: { label: "DSA or coding doubt", hint: "A problem, project or concept you're stuck on" },
  hackathon: { label: "Hackathon and SIH", hint: "Ideas, team, pitch and preparation" },
  talk: { label: "Just talk", hint: "Motivation, pressure, or feeling lost" },
} as const;
export type SessionType = keyof typeof SESSION_TYPES;

export const CATEGORIES = {
  education: "Education",
  engineering: "Engineering",
  career: "Career",
  growth: "Personal Growth",
} as const;
export type Category = keyof typeof CATEGORIES;

export const siteUrl = () => (process.env.SITE_URL || "http://localhost:3000").replace(/\/$/, "");
