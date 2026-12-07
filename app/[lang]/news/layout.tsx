import type { ReactNode } from "react";
import "./news.css";

export default function NewsLayout({ children }: { children: ReactNode }) {
  return <div className="news-room">{children}</div>;
}
