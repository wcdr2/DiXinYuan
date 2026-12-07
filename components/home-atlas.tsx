import type { ArticleCategory } from "@/lib/types";

export function HomeCategoryArt({ category }: { category: ArticleCategory }) {
  return <svg className={`observatory-art observatory-art--${category}`} viewBox="0 0 600 240" fill="none" aria-hidden="true">
    <path d="M0 200L600 90M0 150L600 40M70 240L440 0M250 240L600 20" stroke="currentColor" opacity=".13"/>
    {category === "enterprise" ? <g stroke="currentColor">
      <path d="M130 176V105L180 80L230 105V176L180 201ZM230 176V65L290 35L350 65V176L290 206ZM350 176V115L410 85L470 115V176L410 206Z" fill="currentColor" fillOpacity=".08" strokeWidth="2"/>
      <path d="M180 80V201M290 35V206M410 85V206M130 105L180 130L230 105M230 65L290 95L350 65M350 115L410 145L470 115M100 205L290 235L505 188"/>
      <circle cx="290" cy="35" r="5" fill="currentColor"/>
    </g> : category === "technology" ? <g stroke="currentColor">
      <ellipse cx="310" cy="120" rx="140" ry="48" transform="rotate(-25 310 120)"/>
      <ellipse cx="310" cy="120" rx="140" ry="48" transform="rotate(25 310 120)"/>
      <circle cx="310" cy="120" r="69"/><circle cx="310" cy="120" r="43" strokeDasharray="3 8"/>
      <path d="M270 120H350M310 80V160"/><circle cx="310" cy="120" r="8" fill="currentColor"/>
      <circle cx="433" cy="67" r="7" fill="currentColor"/><path d="M180 205H240M380 35H450" strokeWidth="3"/>
    </g> : <g stroke="currentColor">
      <path d="M150 100L300 30L450 100L300 170ZM150 130L300 200L450 130M150 160L300 230L450 160" fill="currentColor" fillOpacity=".06" strokeWidth="2"/>
      <path d="M220 95L300 57L380 95M240 115L300 87L360 115"/>
      <circle cx="300" cy="30" r="5" fill="currentColor"/>
    </g>}
  </svg>;
}
