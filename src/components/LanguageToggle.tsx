import { useTranslation } from "react-i18next";
import i18n from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Languages } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

export function LanguageToggle() {
  const { i18n: i } = useTranslation();
  const change = (lng: string) => {
    i.changeLanguage(lng);
    localStorage.setItem("siscon-lang", lng);
  };
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="Idioma">
          <Languages className="h-5 w-5" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={() => change("pt")}>🇵🇹 Português {i18n.language === "pt" && "✓"}</DropdownMenuItem>
        <DropdownMenuItem onClick={() => change("en")}>🇬🇧 English {i18n.language === "en" && "✓"}</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
