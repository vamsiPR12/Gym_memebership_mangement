import { Link } from "@tanstack/react-router";
import { Dumbbell } from "lucide-react";
import { gymConfig } from "@/lib/config";

export function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2 text-primary">
      <Dumbbell className="h-7 w-7 shrink-0" />
      <span className="font-display text-2xl font-extrabold uppercase italic tracking-wide">
        {gymConfig.name.split(" ")[0]} <span className="text-foreground">{gymConfig.name.split(" ").slice(1).join(" ")}</span>
      </span>
    </Link>
  );
}
