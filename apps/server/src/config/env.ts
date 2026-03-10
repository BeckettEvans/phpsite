import dotenv from "dotenv";
import { z } from "zod";

dotenv.config();

const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(8787),
  CORS_ORIGIN: z.string().default("http://localhost:5173"),
  LM_STUDIO_BASE_URL: z.url().default("http://127.0.0.1:1234/v1"),
  LM_STUDIO_MODEL: z.string().default("local-model")
});

export const env = envSchema.parse(process.env);
