// Champion row: avatar + name + optional subline; link if href given. min: Zg
import type { ReactNode } from "react";
import { ChampAvatar } from "./ChampAvatar"; // min: Ie

interface ChampLinkProps {
  id: string;
  name: ReactNode;
  sub?: ReactNode;
  href?: string;
}

// min: Zg
export function ChampLink({ id, name, sub, href }: ChampLinkProps) {
  const content = (
    <>
      <ChampAvatar id={id} size={40} />
      <span className="min-w-0">
        <span className="line-clamp-2 break-words text-sm font-medium leading-tight [hyphens:auto] sm:line-clamp-1 sm:text-base sm:leading-normal" lang="ru">{name}</span>
        {sub && <span className="block truncate text-sm text-txt-3">{sub}</span>}
      </span>
    </>
  );
  return href ? (
    <a href={href} className="flex min-w-0 items-center gap-2 py-1 sm:gap-3">
      {content}
    </a>
  ) : (
    <span className="flex min-w-0 items-center gap-2 sm:gap-3">{content}</span>
  );
}
