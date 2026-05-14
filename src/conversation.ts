/**
 * Babu Voice Commander — Conversation Manager
 * Maintains session state, history, and context for multi-turn voice conversations
 */
import { ParsedIntent, processVoiceCommand } from './intent-engine';

export interface ConversationTurn {
  id: number;
  query: string;
  intent: ParsedIntent;
  timestamp: string;
}

export interface Session {
  id: string;
  userId: string;
  language: 'en' | 'ka' | 'ru';
  turns: ConversationTurn[];
  startedAt: string;
  lastActiveAt: string;
  commandCount: number;
  avgConfidence: number;
  avgProcessingMs: number;
}

const sessions = new Map<string, Session>();
let turnCounter = 0;

export function createSession(userId: string = 'anonymous', language: 'en' | 'ka' | 'ru' = 'en'): Session {
  const session: Session = {
    id: `sess_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    userId,
    language,
    turns: [],
    startedAt: new Date().toISOString(),
    lastActiveAt: new Date().toISOString(),
    commandCount: 0,
    avgConfidence: 0,
    avgProcessingMs: 0,
  };
  sessions.set(session.id, session);
  return session;
}

export function getSession(sessionId: string): Session | undefined {
  return sessions.get(sessionId);
}

export async function processInSession(sessionId: string, text: string): Promise<{ session: Session; intent: ParsedIntent }> {
  let session = sessions.get(sessionId);
  if (!session) session = createSession();

  const intent = await processVoiceCommand(text);

  const turn: ConversationTurn = {
    id: ++turnCounter,
    query: text,
    intent,
    timestamp: new Date().toISOString(),
  };

  session.turns.push(turn);
  session.commandCount++;
  session.lastActiveAt = new Date().toISOString();

  // Rolling averages
  const totalConf = session.turns.reduce((s, t) => s + t.intent.confidence, 0);
  const totalMs = session.turns.reduce((s, t) => s + t.intent.processingMs, 0);
  session.avgConfidence = totalConf / session.turns.length;
  session.avgProcessingMs = totalMs / session.turns.length;

  return { session, intent };
}

export function getSessionStats(): { activeSessions: number; totalCommands: number; avgConfidence: number } {
  let totalCommands = 0;
  let totalConf = 0;
  let count = 0;
  for (const s of sessions.values()) {
    totalCommands += s.commandCount;
    if (s.avgConfidence > 0) { totalConf += s.avgConfidence; count++; }
  }
  return {
    activeSessions: sessions.size,
    totalCommands,
    avgConfidence: count > 0 ? totalConf / count : 0,
  };
}

export function cleanupSessions(maxAgeMs: number = 30 * 60 * 1000): number {
  const cutoff = Date.now() - maxAgeMs;
  let removed = 0;
  for (const [id, s] of sessions) {
    if (new Date(s.lastActiveAt).getTime() < cutoff) {
      sessions.delete(id);
      removed++;
    }
  }
  return removed;
}
