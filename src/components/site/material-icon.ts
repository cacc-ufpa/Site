import {
  BookOpen,
  BookOpenText,
  Bookmark,
  CirclePlay,
  FolderGit2,
  GraduationCap,
  Newspaper,
  RouteIcon,
  Terminal,
  Wrench,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

const MATERIAL_ICONS: Record<string, LucideIcon> = {
  manual: BookOpenText,
  livro: BookOpen,
  curso: GraduationCap,
  video: CirclePlay,
  artigo: Newspaper,
  ferramenta: Wrench,
  repositorio: FolderGit2,
  pratica: Terminal,
  trilha: RouteIcon,
};

// Content editors type the material type by hand ("Prática", "PRATICA"), so match it without case or accents.
export function materialIcon(type: string): LucideIcon {
  const key = type
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .trim()
    .toLowerCase();
  return MATERIAL_ICONS[key] ?? Bookmark;
}
