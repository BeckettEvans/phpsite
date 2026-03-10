const parseNumber = (value: string | undefined, fallback: number): number => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

export const env = {
  port: parseNumber(process.env.PORT, 8787),
  lmStudioBaseUrl: process.env.LM_STUDIO_BASE_URL ?? 'http://127.0.0.1:1234/v1',
  lmStudioApiKey: process.env.LM_STUDIO_API_KEY ?? 'lm-studio',
  lmStudioModel: process.env.LM_STUDIO_MODEL,
  browserHeadless: process.env.BROWSER_HEADLESS !== 'false',
  browserWidth: parseNumber(process.env.BROWSER_WIDTH, 1440),
  browserHeight: parseNumber(process.env.BROWSER_HEIGHT, 900),
};
