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

// Quem edita o conteúdo digita o tipo de material à mão ("Prática", "PRATICA"), então a comparação ignora maiúsculas e
// acentos.
export function materialIcon(type: string): LucideIcon {
  const key = type
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .trim()
    .toLowerCase();
  return MATERIAL_ICONS[key] ?? Bookmark;
}
