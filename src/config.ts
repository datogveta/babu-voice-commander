/**
 * Babu Voice Commander — Configuration
 * Azure AI Services + Gemini AI integration config
 */
import { z } from 'zod';
import dotenv from 'dotenv';

dotenv.config();

const ConfigSchema = z.object({
  // Azure AI Services
  AZURE_SPEECH_KEY: z.string().default(''),
  AZURE_SPEECH_REGION: z.string().default('eastus'),
  AZURE_LANGUAGE_ENDPOINT: z.string().default(''),
  AZURE_LANGUAGE_KEY: z.string().default(''),
  AZURE_OPENAI_ENDPOINT: z.string().default(''),
  AZURE_OPENAI_KEY: z.string().default(''),
  AZURE_OPENAI_DEPLOYMENT: z.string().default('gpt-4o'),

  // Google Gemini (primary LLM)
  GOOGLE_GENERATIVE_AI_API_KEY: z.string().default(''),
  GEMINI_MODEL: z.string().default('gemini-2.5-flash'),

  // Azure Infrastructure
  AZURE_TENANT_ID: z.string().default(''),
  AZURE_CLIENT_ID: z.string().default(''),
  AZURE_CLIENT_SECRET: z.string().default(''),
  AZURE_KEYVAULT_URL: z.string().default(''),

  // Server
  PORT: z.coerce.number().default(3000),
  HOST: z.string().default('0.0.0.0'),
  NODE_ENV: z.string().default('development'),

  // Voice
  DEFAULT_LANGUAGE: z.string().default('en'),
  SUPPORTED_LANGUAGES: z.string().default('en,ka,ru'),
  TTS_VOICE_EN: z.string().default('en-US-GuyNeural'),
  TTS_VOICE_KA: z.string().default('ka-GE-GiorgiNeural'),
  TTS_VOICE_RU: z.string().default('ru-RU-DmitryNeural'),

  // Telegram
  TELEGRAM_BOT_TOKEN: z.string().default(''),
  TELEGRAM_CHAT_ID: z.string().default(''),
});

export type Config = z.infer<typeof ConfigSchema>;

let _config: Config | null = null;

export function getConfig(): Config {
  if (!_config) {
    _config = ConfigSchema.parse(process.env);
  }
  return _config;
}
