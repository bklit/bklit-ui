import { CopyButton } from "@/components/copy-button";
import { skillsInstallCommand } from "@/lib/skills-install";

export function SkillsInstallCommand({ skill }: { skill?: string }) {
  const command = skillsInstallCommand(skill);
  return (
    <div className="not-prose flex items-center justify-between gap-2 rounded-lg border bg-muted/40 py-1 pr-1 pl-3">
      <code className="select-all text-foreground text-xs sm:text-sm">
        {command}
      </code>
      <CopyButton
        aria-label={
          skill
            ? `Copy ${skill} install command`
            : "Copy agent skills install command"
        }
        text={command}
      />
    </div>
  );
}
