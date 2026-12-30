import { Badge } from "@/components/ui/badge";
import { PROFILE } from "@/data/profile";

export function SkillGroups() {
  return (
    <>
      {PROFILE.skills.map((group) => (
        <div
          key={group.group}
          className="rounded-xl border border-border bg-card p-5 transition-colors duration-200 hover:border-accent/40"
        >
          <h3 className="text-sm font-semibold text-foreground">{group.group}</h3>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {group.items.map((item) => (
              <Badge key={item} variant="secondary">
                {item}
              </Badge>
            ))}
          </div>
        </div>
      ))}
    </>
  );
}
