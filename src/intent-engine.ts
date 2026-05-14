/**
 * Babu Voice Commander — AI Intent Engine
 * Multilingual NLU: regex fast-path + Gemini LLM fallback
 * Supports: English, Georgian (ქართული), Russian
 */

export type ServiceProvider =
  | 'wolt' | 'glovo' | 'bolt' | 'yandex_go' | 'alibabu'
  | 'escrow' | 'wallet' | 'handyman' | 'pharmacy' | 'custom'
  | 'cinema' | 'beauty' | 'cleaning' | 'parking' | 'cashout'
  | 'group_buy' | 'accounting' | 'odoo' | 'wedding' | 'real_estate'
  | 'babysitter' | 'agriculture' | 'gaming' | 'tutor' | 'doctor'
  | 'auto' | 'restaurant' | 'gym' | 'events' | 'jobs' | 'loans' | 'courier';

export type IntentCategory =
  | 'food_order' | 'taxi' | 'delivery' | 'shopping' | 'escrow'
  | 'wallet' | 'handyman' | 'pharmacy' | 'recommendation' | 'gift'
  | 'status' | 'navigation' | 'cinema' | 'beauty' | 'cleaning'
  | 'parking' | 'cashout' | 'group_buy' | 'accounting' | 'wedding'
  | 'real_estate' | 'babysitter' | 'agriculture' | 'gaming' | 'tutor'
  | 'doctor' | 'auto' | 'restaurant' | 'gym' | 'events' | 'jobs'
  | 'loans' | 'courier' | 'unknown';

export interface ParsedIntent {
  category: IntentCategory;
  provider: ServiceProvider;
  action: string;
  query: string;
  params: Record<string, string>;
  confidence: number;
  deepLink?: string;
  inAppRoute?: string;
  voiceResponse: string;
  language: 'en' | 'ka' | 'ru';
  processingMs: number;
  source: 'regex' | 'gemini' | 'azure-clu' | 'fallback';
}

// ═══════════════════════════════════════════
// Multilingual Intent Patterns (30+ categories × 3 languages)
// ═══════════════════════════════════════════

const PATTERNS: { pattern: RegExp; category: IntentCategory; provider: ServiceProvider }[] = [
  // English
  { pattern: /\b(order|get me|bring me|deliver).*(food|sushi|pizza|burger|khinkali|khachapuri)\b/i, category: 'food_order', provider: 'wolt' },
  { pattern: /\b(wolt|from wolt)\b/i, category: 'food_order', provider: 'wolt' },
  { pattern: /\b(glovo|from glovo)\b/i, category: 'food_order', provider: 'glovo' },
  { pattern: /\b(hungry|eat|dinner|lunch|breakfast)\b/i, category: 'food_order', provider: 'wolt' },
  { pattern: /\b(taxi|cab|ride|pick me up|take me|bolt|uber)\b/i, category: 'taxi', provider: 'bolt' },
  { pattern: /\b(yandex|yandex go)\b/i, category: 'taxi', provider: 'yandex_go' },
  { pattern: /\b(escrow|smart pay|lock funds|safe payment)\b/i, category: 'escrow', provider: 'escrow' },
  { pattern: /\b(balance|wallet|send money|swap|cash out)\b/i, category: 'wallet', provider: 'wallet' },
  { pattern: /\b(fix|repair|plumber|electrician|handyman|broken|leak)\b/i, category: 'handyman', provider: 'handyman' },
  { pattern: /\b(pharmacy|medicine|aspirin|pill|sick|headache)\b/i, category: 'pharmacy', provider: 'pharmacy' },
  { pattern: /\b(gift|present|flowers|surprise)\b/i, category: 'gift', provider: 'alibabu' },
  { pattern: /\b(recommend|suggest|best|where.*(eat|drink|go))\b/i, category: 'recommendation', provider: 'alibabu' },
  { pattern: /\b(movie|cinema|film|ticket|concert|theater)\b/i, category: 'cinema', provider: 'cinema' },
  { pattern: /\b(haircut|salon|barber|spa|massage|manicure|beauty)\b/i, category: 'beauty', provider: 'beauty' },
  { pattern: /\b(clean|cleaning|cleaner|maid|deep clean)\b/i, category: 'cleaning', provider: 'cleaning' },
  { pattern: /\b(park|parking|find parking)\b/i, category: 'parking', provider: 'parking' },
  { pattern: /\b(cash out|cashout|withdraw|atm)\b/i, category: 'cashout', provider: 'cashout' },
  { pattern: /\b(group buy|bulk|collective|wholesale)\b/i, category: 'group_buy', provider: 'group_buy' },
  { pattern: /\b(accounting|invoice|erp|odoo|bookkeeping)\b/i, category: 'accounting', provider: 'odoo' },
  { pattern: /\b(wedding|marry|bride|venue|tamada|supra)\b/i, category: 'wedding', provider: 'wedding' },
  { pattern: /\b(apartment|house|rent|property|real estate|mortgage)\b/i, category: 'real_estate', provider: 'real_estate' },
  { pattern: /\b(babysit|nanny|childcare|sitter)\b/i, category: 'babysitter', provider: 'babysitter' },
  { pattern: /\b(farm|harvest|organic|honey|cheese)\b/i, category: 'agriculture', provider: 'agriculture' },
  { pattern: /\b(game|gaming|esport|tournament)\b/i, category: 'gaming', provider: 'gaming' },
  { pattern: /\b(tutor|lesson|course|bootcamp|study)\b/i, category: 'tutor', provider: 'tutor' },
  { pattern: /\b(doctor|clinic|appointment|dentist|health)\b/i, category: 'doctor', provider: 'doctor' },
  { pattern: /\b(car.*buy|buy.*car|auto.*market|test drive)\b/i, category: 'auto', provider: 'auto' },
  { pattern: /\b(restaurant|reserv|table|book.*table|dining)\b/i, category: 'restaurant', provider: 'restaurant' },
  { pattern: /\b(gym|workout|fitness|yoga|swimming|boxing)\b/i, category: 'gym', provider: 'gym' },
  { pattern: /\b(event|concert|festival|ticket|jazz)\b/i, category: 'events', provider: 'events' },
  { pattern: /\b(job|hiring|vacancy|apply|resume|career)\b/i, category: 'jobs', provider: 'jobs' },
  { pattern: /\b(loan|borrow|credit|financing|microfinance)\b/i, category: 'loans', provider: 'loans' },
  { pattern: /\b(courier|send.*package|express.*delivery|parcel)\b/i, category: 'courier', provider: 'courier' },

  // Georgian (ქართული)
  { pattern: /მომიტანე|მინდა.*ჭამა|მშია|დამიკვეთე/i, category: 'food_order', provider: 'wolt' },
  { pattern: /ტაქსი|წამიყვანე|მანქანა/i, category: 'taxi', provider: 'bolt' },
  { pattern: /საჩუქარი|გავუგზავნო/i, category: 'gift', provider: 'alibabu' },
  { pattern: /ბალანსი|საფულე/i, category: 'wallet', provider: 'wallet' },
  { pattern: /ფილმი|კინო|ბილეთი/i, category: 'cinema', provider: 'cinema' },
  { pattern: /სილამაზე|პარიკმახერი|სალონი|მასაჟი/i, category: 'beauty', provider: 'beauty' },
  { pattern: /აფთიაქი|წამალი/i, category: 'pharmacy', provider: 'pharmacy' },
  { pattern: /შეკეთება|სანტექნიკა|ელექტრიკოსი/i, category: 'handyman', provider: 'handyman' },
  { pattern: /ქორწილი|ტამადა/i, category: 'wedding', provider: 'wedding' },
  { pattern: /ბინა|სახლი|ქირავდება/i, category: 'real_estate', provider: 'real_estate' },
  { pattern: /ექიმი|კლინიკა/i, category: 'doctor', provider: 'doctor' },
  { pattern: /სამუშაო|ვაკანსია/i, category: 'jobs', provider: 'jobs' },

  // Russian
  { pattern: /закажи.*еду|хочу есть|голодный|доставка еды/i, category: 'food_order', provider: 'wolt' },
  { pattern: /такси|отвези|машину.*вызови|поехали/i, category: 'taxi', provider: 'bolt' },
  { pattern: /эскроу|безопасная.*оплата/i, category: 'escrow', provider: 'escrow' },
  { pattern: /баланс|кошелек|перевод/i, category: 'wallet', provider: 'wallet' },
  { pattern: /аптека|лекарство|таблетка|болит/i, category: 'pharmacy', provider: 'pharmacy' },
  { pattern: /ремонт|сантехник|электрик|мастер/i, category: 'handyman', provider: 'handyman' },
  { pattern: /свадьба|невеста|тамада/i, category: 'wedding', provider: 'wedding' },
  { pattern: /квартира|аренда|недвижимость/i, category: 'real_estate', provider: 'real_estate' },
  { pattern: /врач|клиника|доктор/i, category: 'doctor', provider: 'doctor' },
  { pattern: /работа|вакансия|резюме/i, category: 'jobs', provider: 'jobs' },
];

// ═══════════════════════════════════════════
// Voice Response Templates
// ═══════════════════════════════════════════

const RESPONSES: Record<IntentCategory, { response: string; route: string }> = {
  food_order: { response: 'Opening food delivery. What would you like to order?', route: '/food' },
  taxi: { response: 'Booking your ride. Where are you going?', route: '/taxi' },
  delivery: { response: 'Checking your deliveries.', route: '/deliveries' },
  shopping: { response: 'Opening the marketplace.', route: '/shop' },
  escrow: { response: 'Opening Smart Escrow for secure payments.', route: '/escrow' },
  wallet: { response: 'Opening your Babu wallet.', route: '/wallet' },
  handyman: { response: 'Finding a specialist near you.', route: '/handyman' },
  pharmacy: { response: 'Opening pharmacy delivery.', route: '/pharmacy' },
  recommendation: { response: 'Let me find the best options for you.', route: '/recommendations' },
  gift: { response: 'Opening the gift shop.', route: '/gifts' },
  status: { response: 'Checking your order status.', route: '/status' },
  navigation: { response: 'Navigating to your destination.', route: '/' },
  cinema: { response: 'Showing movies and events near you.', route: '/cinema' },
  beauty: { response: 'Finding salons and spas nearby.', route: '/beauty' },
  cleaning: { response: 'Booking cleaning service.', route: '/cleaning' },
  parking: { response: 'Finding parking nearby.', route: '/parking' },
  cashout: { response: 'Opening cashout options.', route: '/cashout' },
  group_buy: { response: 'Opening group deals.', route: '/group-buy' },
  accounting: { response: 'Opening accounting dashboard.', route: '/accounting' },
  wedding: { response: 'Opening wedding planner.', route: '/wedding' },
  real_estate: { response: 'Searching properties for you.', route: '/real-estate' },
  babysitter: { response: 'Finding verified childcare.', route: '/babysitter' },
  agriculture: { response: 'Opening farm marketplace.', route: '/agriculture' },
  gaming: { response: 'Opening gaming hub.', route: '/gaming' },
  tutor: { response: 'Finding tutors and courses.', route: '/tutor' },
  doctor: { response: 'Booking medical appointment.', route: '/doctor' },
  auto: { response: 'Opening auto marketplace.', route: '/auto' },
  restaurant: { response: 'Reserving a table for you.', route: '/restaurants' },
  gym: { response: 'Finding fitness options nearby.', route: '/gym' },
  events: { response: 'Showing upcoming events.', route: '/events' },
  jobs: { response: 'Searching job listings.', route: '/jobs' },
  loans: { response: 'Opening financing options.', route: '/loans' },
  courier: { response: 'Booking express delivery.', route: '/courier' },
  unknown: { response: 'Let me figure that out for you.', route: '/assistant' },
};

// ═══════════════════════════════════════════
// Language Detection
// ═══════════════════════════════════════════

export function detectLanguage(text: string): 'en' | 'ka' | 'ru' {
  if (/[\u10A0-\u10FF]/.test(text)) return 'ka';
  if (/[\u0400-\u04FF]/.test(text)) return 'ru';
  return 'en';
}

// ═══════════════════════════════════════════
// Fast Local Intent Detection (< 1ms)
// ═══════════════════════════════════════════

export function detectIntentLocal(text: string): ParsedIntent | null {
  const start = Date.now();
  const lang = detectLanguage(text);

  for (const { pattern, category, provider } of PATTERNS) {
    if (pattern.test(text)) {
      const info = RESPONSES[category];
      return {
        category, provider,
        action: category,
        query: text,
        params: {},
        confidence: 0.85,
        inAppRoute: info.route,
        voiceResponse: info.response,
        language: lang,
        processingMs: Date.now() - start,
        source: 'regex',
      };
    }
  }
  return null;
}

// ═══════════════════════════════════════════
// Gemini LLM Fallback (200-800ms)
// ═══════════════════════════════════════════

export async function detectIntentAI(text: string): Promise<ParsedIntent> {
  const start = Date.now();
  const lang = detectLanguage(text);

  try {
    const { google } = await import('@ai-sdk/google');
    const { generateText } = await import('ai');
    const { getConfig } = await import('./config');
    const config = getConfig();

    const result = await generateText({
      model: google(config.GEMINI_MODEL),
      system: COMMANDER_SYSTEM_PROMPT,
      prompt: `Voice command: "${text}"`,
    });

    const cleaned = result.text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    const parsed = JSON.parse(cleaned);

    return {
      category: parsed.category || 'unknown',
      provider: 'alibabu',
      action: parsed.action || 'inform',
      query: text,
      params: {},
      confidence: parsed.confidence || 0.6,
      deepLink: parsed.url || undefined,
      inAppRoute: parsed.url ? undefined : '/assistant',
      voiceResponse: parsed.spoken || "I'll help you with that.",
      language: lang,
      processingMs: Date.now() - start,
      source: 'gemini',
    };
  } catch (err) {
    return {
      category: 'unknown', provider: 'alibabu', action: 'fallback',
      query: text, params: {}, confidence: 0.2,
      inAppRoute: '/assistant',
      voiceResponse: "Sorry, I couldn't understand that. Please try again.",
      language: lang,
      processingMs: Date.now() - start,
      source: 'fallback',
    };
  }
}

// ═══════════════════════════════════════════
// Unified Intent Pipeline
// ═══════════════════════════════════════════

export async function processVoiceCommand(text: string): Promise<ParsedIntent> {
  // 1. Try fast regex detection first (< 1ms)
  const local = detectIntentLocal(text);
  if (local) return local;

  // 2. Fall back to Gemini AI (200-800ms)
  return detectIntentAI(text);
}

const COMMANDER_SYSTEM_PROMPT = `You are Babu Commander — the voice AI for Alibabu, the Silk Road Super App.

RESPOND WITH ONLY VALID JSON:
{"spoken":"...","action":"...","category":"...","url":"...","confidence":0.0-1.0}

- "spoken" = What to say aloud (MAX 20 words)
- "action" = navigate|search|recommend|inform|order|book|unknown
- "category" = food|taxi|shopping|restaurant|hotel|nightlife|culture|service|wallet|escrow|general
- "url" = Deep link URL if applicable, null otherwise
- "confidence" = 0.0-1.0

LOCAL KNOWLEDGE — TBILISI:
- Shavi Lomi (Modern Georgian) — Babu Partner
- Barbarestan (19th century recipes, $$$)
- Machakhela (best khinkali) — Babu Partner
- Bassiani (world-famous techno club)
- Rooms Hotel (design hotel, rooftop)
- Wine Factory N1 (200+ wines) — Babu Partner

SERVICES: Wolt (food), Bolt (taxi), Glovo (delivery), MisterMaster (repairs)
Be warm, concise. Mention Babu Partners first.`;
