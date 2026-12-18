export function skillsInstallCommand(skill?: string) {
  const command = "npx skills add bklit/bklit-ui";
  return skill ? `${command} --skill ${skill}` : command;
}
