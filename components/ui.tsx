import type { Video } from "@/lib/videos";
import { CATEGORIES, type Category } from "@/lib/config";

export function VideoCard({ v }: { v: Video }) {
  return (
    <a className={v.is_short ? "video short" : "video"} href={v.is_short ? `https://www.youtube.com/shorts/${v.id}` : `https://www.youtube.com/watch?v=${v.id}`} target="_blank" rel="noopener">
      <img src={`https://i.ytimg.com/vi/${v.id}/${v.is_short ? "hqdefault" : "mqdefault"}.jpg`} alt="" loading="lazy" width={320} height={180} />
      <h3>{v.title}</h3>
      <p>{CATEGORIES[v.category]}</p>
    </a>
  );
}

const paths: Record<Category, string> = {
  education: "M12 6c-2-1.6-5-2-9-2v14c4 0 7 .4 9 2 2-1.600 5-2 9-2V4c-4 0-7 .4-9 2Zm0 0v14",
  engineering: "M3 4h18v12H3zM9 20h6M12 16v4M9.500 7.500 7 10l2.500 2.500M14.500 7.500 17 10l-2.500 2.500",
  career: "M4 20v-5h3v5zM10.500 20v-9h3v9zM17 20V7h3v13zM4 10l6-5 3 2 6-5M15.500 2H19v3.500",
  growth: "M7 15h10l-1 6H8zM12 15V8M12 10c0-4-3-6-7-6 0 4 3 6 7 6ZM12 8c0-3 2.500-5 7-5 0 4-3 6-7 6",
};
export const PillarIcon = ({ c }: { c: Category }) => (
  <svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true"><path d={paths[c]} /></svg>
);
