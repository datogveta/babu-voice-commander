/**
 * Azure Speech Services Integration
 * STT (Speech-to-Text) + TTS (Text-to-Speech) via Azure Cognitive Services
 */
import { getConfig } from './config';

export interface SpeechResult {
  text: string;
  language: string;
  confidence: number;
  durationMs: number;
}

export interface VoiceProfile {
  locale: string;
  voiceName: string;
  rate: number;
  pitch: string;
}

export const VOICE_PROFILES: Record<string, VoiceProfile> = {
  en: { locale: 'en-US', voiceName: 'en-US-GuyNeural', rate: 0.95, pitch: '-5%' },
  ka: { locale: 'ka-GE', voiceName: 'ka-GE-GiorgiNeural', rate: 0.90, pitch: '-3%' },
  ru: { locale: 'ru-RU', voiceName: 'ru-RU-DmitryNeural', rate: 0.92, pitch: '-4%' },
};

/**
 * Generate SSML for Azure TTS with Babu's authoritative voice
 */
export function generateSSML(text: string, lang: string = 'en'): string {
  const profile = VOICE_PROFILES[lang] || VOICE_PROFILES.en;
  const config = getConfig();
  const voiceName = lang === 'ka' ? config.TTS_VOICE_KA
    : lang === 'ru' ? config.TTS_VOICE_RU
    : config.TTS_VOICE_EN;

  return `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="${profile.locale}">
  <voice name="${voiceName}">
    <prosody rate="${profile.rate}" pitch="${profile.pitch}">
      ${escapeXml(text)}
    </prosody>
  </voice>
</speak>`;
}

/**
 * Initialize Azure Speech SDK for server-side STT
 */
export async function transcribeAudio(audioBuffer: Buffer, lang: string = 'en'): Promise<SpeechResult> {
  const config = getConfig();
  if (!config.AZURE_SPEECH_KEY) {
    throw new Error('AZURE_SPEECH_KEY not configured');
  }

  const sdk = await import('microsoft-cognitiveservices-speech-sdk');
  const start = Date.now();

  const speechConfig = sdk.SpeechConfig.fromSubscription(config.AZURE_SPEECH_KEY, config.AZURE_SPEECH_REGION);
  const profile = VOICE_PROFILES[lang] || VOICE_PROFILES.en;
  speechConfig.speechRecognitionLanguage = profile.locale;

  // Auto language detection for multilingual input
  const autoDetect = sdk.AutoDetectSourceLanguageConfig.fromLanguages(['en-US', 'ka-GE', 'ru-RU']);

  const pushStream = sdk.AudioInputStream.createPushStream();
  pushStream.write(audioBuffer.buffer.slice(audioBuffer.byteOffset, audioBuffer.byteOffset + audioBuffer.byteLength) as ArrayBuffer);
  pushStream.close();

  const audioConfig = sdk.AudioConfig.fromStreamInput(pushStream);
  const recognizer = new sdk.SpeechRecognizer(speechConfig, audioConfig);

  return new Promise((resolve, reject) => {
    recognizer.recognizeOnceAsync(
      (result) => {
        recognizer.close();
        if (result.reason === sdk.ResultReason.RecognizedSpeech) {
          resolve({
            text: result.text,
            language: lang,
            confidence: 0.9,
            durationMs: Date.now() - start,
          });
        } else {
          reject(new Error(`Speech recognition failed: ${result.reason}`));
        }
      },
      (err) => { recognizer.close(); reject(err); }
    );
  });
}

/**
 * Synthesize speech from text using Azure TTS
 */
export async function synthesizeSpeech(text: string, lang: string = 'en'): Promise<Buffer> {
  const config = getConfig();
  if (!config.AZURE_SPEECH_KEY) {
    throw new Error('AZURE_SPEECH_KEY not configured');
  }

  const sdk = await import('microsoft-cognitiveservices-speech-sdk');
  const speechConfig = sdk.SpeechConfig.fromSubscription(config.AZURE_SPEECH_KEY, config.AZURE_SPEECH_REGION);
  speechConfig.speechSynthesisOutputFormat = sdk.SpeechSynthesisOutputFormat.Audio16Khz32KBitRateMonoMp3;

  const ssml = generateSSML(text, lang);
  const synthesizer = new sdk.SpeechSynthesizer(speechConfig, undefined);

  return new Promise((resolve, reject) => {
    synthesizer.speakSsmlAsync(
      ssml,
      (result) => {
        synthesizer.close();
        if (result.reason === sdk.ResultReason.SynthesizingAudioCompleted) {
          resolve(Buffer.from(result.audioData));
        } else {
          reject(new Error(`TTS failed: ${result.reason}`));
        }
      },
      (err) => { synthesizer.close(); reject(err); }
    );
  });
}

function escapeXml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
