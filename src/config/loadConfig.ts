export function loadConfig(env: NodeJS.ProcessEnv = process.env): {
  port: number;
} {
  const num = (v: string | undefined, d: number) =>
    v === undefined || v === "" ? d : Number(v);
  return {
    port: num(env.PORT, 4001),
  };
}
