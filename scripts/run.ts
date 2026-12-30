export async function run(...command: string[]): Promise<boolean> {
  return (await Bun.spawn(command, { stdio: ["inherit", "inherit", "inherit"] }).exited) === 0;
}

export async function read(...command: string[]): Promise<string | undefined> {
  if (!Bun.which(command[0] ?? "")) return undefined;
  const child = Bun.spawn(command, { stdout: "pipe", stderr: "ignore" });
  const text = await new Response(child.stdout).text();
  return (await child.exited) === 0 ? text.trim() : undefined;
}
