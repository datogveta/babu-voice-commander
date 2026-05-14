/**
 * Babu Voice Commander — API Server
 * Azure AI + Gemini-powered multilingual voice agent
 */
import Fastify from 'fastify';
import cors from '@fastify/cors';
import { getConfig } from './config';
import { processVoiceCommand, detectIntentLocal, detectLanguage } from './intent-engine';
import { generateSSML, transcribeAudio, synthesizeSpeech, VOICE_PROFILES } from './speech';
import { createSession, getSession, processInSession, getSessionStats, cleanupSessions } from './conversation';

const app = Fastify({ logger: true });

async function main() {
  const config = getConfig();
  await app.register(cors, { origin: true });

  // ═══════════════════════ Health ═══════════════════════

  app.get('/health', async () => ({
    status: 'operational',
    service: 'babu-voice-commander',
    version: '1.0.0',
    ai: { gemini: !!config.GOOGLE_GENERATIVE_AI_API_KEY, azure_speech: !!config.AZURE_SPEECH_KEY },
    languages: config.SUPPORTED_LANGUAGES.split(','),
    timestamp: new Date().toISOString(),
  }));

  // ═══════════════════════ Intent Detection ═══════════════════════

  app.post('/api/intent', async (req) => {
    const { text, language } = req.body as any;
    if (!text) return { error: 'text required' };
    const intent = await processVoiceCommand(text);
    return intent;
  });

  app.post('/api/intent/local', async (req) => {
    const { text } = req.body as any;
    if (!text) return { error: 'text required' };
    const intent = detectIntentLocal(text);
    return intent || { category: 'unknown', confidence: 0, source: 'no_match' };
  });

  app.post('/api/detect-language', async (req) => {
    const { text } = req.body as any;
    return { language: detectLanguage(text || ''), text };
  });

  // ═══════════════════════ Speech Services ═══════════════════════

  app.post('/api/tts', async (req, reply) => {
    const { text, language } = req.body as any;
    if (!text) return { error: 'text required' };
    try {
      const audio = await synthesizeSpeech(text, language || 'en');
      reply.type('audio/mpeg').send(audio);
    } catch (err: any) {
      return { error: err.message, hint: 'Configure AZURE_SPEECH_KEY' };
    }
  });

  app.post('/api/stt', async (req, reply) => {
    const { language } = req.query as any;
    try {
      const chunks: Buffer[] = [];
      for await (const chunk of req.raw) chunks.push(chunk as Buffer);
      const audio = Buffer.concat(chunks);
      const result = await transcribeAudio(audio, language || 'en');
      return result;
    } catch (err: any) {
      return { error: err.message, hint: 'Configure AZURE_SPEECH_KEY' };
    }
  });

  app.post('/api/ssml', async (req) => {
    const { text, language } = req.body as any;
    return { ssml: generateSSML(text || 'Hello', language || 'en') };
  });

  // ═══════════════════════ Sessions ═══════════════════════

  app.post('/api/session/create', async (req) => {
    const { userId, language } = req.body as any;
    return createSession(userId, language);
  });

  app.post('/api/session/:id/command', async (req) => {
    const { id } = req.params as any;
    const { text } = req.body as any;
    if (!text) return { error: 'text required' };
    return processInSession(id, text);
  });

  app.get('/api/session/:id', async (req) => {
    const { id } = req.params as any;
    const session = getSession(id);
    return session || { error: 'Session not found' };
  });

  app.get('/api/stats', async () => ({
    ...getSessionStats(),
    voices: VOICE_PROFILES,
    uptime: process.uptime(),
  }));

  app.post('/api/cleanup', async () => {
    const removed = cleanupSessions();
    return { removed, remaining: getSessionStats().activeSessions };
  });

  // ═══════════════════════ Azure Marketplace ═══════════════════════

  app.post('/api/azure/webhook', async (req) => {
    const body = req.body as any;
    console.log('Azure Marketplace webhook:', JSON.stringify(body));
    return { status: 'accepted', action: body?.action };
  });

  // ═══════════════════════ Landing Page ═══════════════════════

  app.get('/', async (_, reply) => {
    reply.type('text/html');
    return LANDING_HTML;
  });

  // ═══════════════════════ Start ═══════════════════════

  try {
    await app.listen({ port: config.PORT, host: config.HOST });
    console.log(`\n🎤 Babu Voice Commander v1.0.0`);
    console.log(`   Server:    http://${config.HOST}:${config.PORT}`);
    console.log(`   Intent:    http://${config.HOST}:${config.PORT}/api/intent`);
    console.log(`   Languages: ${config.SUPPORTED_LANGUAGES}`);
    console.log(`   Gemini:    ${config.GOOGLE_GENERATIVE_AI_API_KEY ? '✅' : '⚠️ not configured'}`);
    console.log(`   Azure STT: ${config.AZURE_SPEECH_KEY ? '✅' : '⚠️ not configured'}\n`);
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }
}

const LANDING_HTML = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Babu Voice Commander — AI Voice Agent</title>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;800&display=swap" rel="stylesheet">
  <style>
    *{margin:0;padding:0;box-sizing:border-box}
    body{font-family:'Inter',sans-serif;background:#08080f;color:#e5e5e5;min-height:100vh}
    .hero{text-align:center;padding:80px 20px 40px}
    h1{font-size:3rem;font-weight:800;background:linear-gradient(135deg,#f59e0b,#ef4444,#8b5cf6);-webkit-background-clip:text;-webkit-text-fill-color:transparent;margin-bottom:12px}
    .sub{font-size:1.1rem;color:#a3a3a3;max-width:600px;margin:0 auto 40px}
    .badge-row{display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-bottom:48px}
    .badge{padding:6px 16px;border-radius:999px;font-size:.75rem;font-weight:600;border:1px solid}
    .b-ai{background:#8b5cf6/15;border-color:#8b5cf620;color:#a78bfa}
    .b-azure{background:#0078d4/15;border-color:#0078d420;color:#60a5fa}
    .b-lang{background:#22c55e/15;border-color:#22c55e20;color:#4ade80}
    .mic{width:160px;height:160px;border-radius:50%;background:linear-gradient(135deg,#f59e0b,#ef4444);display:flex;align-items:center;justify-content:center;margin:0 auto 24px;font-size:4rem;box-shadow:0 0 80px #f59e0b30;animation:pulse 3s infinite}
    @keyframes pulse{0%,100%{box-shadow:0 0 40px #f59e0b20}50%{box-shadow:0 0 100px #f59e0b40,0 0 200px #ef444420}}
    .demo{max-width:500px;margin:0 auto 48px;display:flex;gap:8px}
    .demo input{flex:1;padding:14px 20px;background:#171717;border:1px solid #262626;border-radius:12px;color:#fff;font-size:.95rem;outline:none}
    .demo input:focus{border-color:#f59e0b}
    .demo button{padding:14px 28px;background:linear-gradient(135deg,#f59e0b,#ef4444);border:none;border-radius:12px;color:#000;font-weight:700;cursor:pointer;font-size:.95rem}
    .demo button:hover{opacity:.9}
    #result{max-width:500px;margin:0 auto 48px;min-height:60px}
    .result-card{background:#171717;border:1px solid #262626;border-radius:16px;padding:20px;text-align:left}
    .result-card .cat{display:flex;align-items:center;gap:8px;margin-bottom:8px}
    .result-card .cat span{font-size:1.5rem}
    .result-card .cat strong{color:#f59e0b;text-transform:capitalize}
    .result-card .resp{color:#a3a3a3;font-size:.9rem}
    .result-card .meta{margin-top:12px;display:flex;gap:16px;font-size:.75rem;color:#525252}
    .grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:16px;max-width:900px;margin:0 auto;padding:0 20px 60px}
    .card{background:#111;border:1px solid #1a1a1a;border-radius:16px;padding:24px;text-align:center;transition:all .2s}
    .card:hover{border-color:#f59e0b40;transform:translateY(-2px)}
    .card .icon{font-size:2rem;margin-bottom:8px}
    .card h3{font-size:.9rem;margin-bottom:4px}
    .card p{font-size:.75rem;color:#737373}
    .section-title{text-align:center;font-size:1.3rem;font-weight:700;margin:0 0 24px;color:#fff}
    .footer{text-align:center;padding:40px;color:#525252;font-size:.8rem}
    .footer a{color:#f59e0b;text-decoration:none}
    .langs{display:flex;gap:12px;justify-content:center;margin-bottom:48px}
    .lang-btn{padding:10px 20px;border-radius:12px;background:#171717;border:1px solid #262626;color:#e5e5e5;font-size:.85rem;cursor:pointer;transition:all .2s}
    .lang-btn:hover,.lang-btn.active{border-color:#f59e0b;background:#f59e0b10}
  </style>
</head>
<body>
  <div class="hero">
    <div class="mic">🎤</div>
    <h1>Babu Voice Commander</h1>
    <p class="sub">Multilingual AI Voice Agent for the Silk Road Super App. Understands English, Georgian, and Russian — routes to 30+ service categories instantly.</p>
    <div class="badge-row">
      <span class="badge b-ai">🧠 Gemini 2.5 Flash</span>
      <span class="badge b-azure">☁️ Azure AI Services</span>
      <span class="badge b-lang">🌍 3 Languages</span>
      <span class="badge b-ai">⚡ &lt;1ms Local NLU</span>
    </div>
  </div>

  <div class="langs">
    <button class="lang-btn active" onclick="setLang('en')">🇬🇧 English</button>
    <button class="lang-btn" onclick="setLang('ka')">🇬🇪 ქართული</button>
    <button class="lang-btn" onclick="setLang('ru')">🇷🇺 Русский</button>
  </div>

  <div class="demo">
    <input id="input" placeholder='Try: "Order pizza from Wolt" or "მომიტანე პიცა"' onkeydown="if(event.key==='Enter')go()"/>
    <button onclick="go()">Ask Babu</button>
  </div>
  <div id="result"></div>

  <h2 class="section-title">30+ Service Categories</h2>
  <div class="grid">
    <div class="card"><div class="icon">🍽️</div><h3>Food Delivery</h3><p>Wolt, Glovo integration</p></div>
    <div class="card"><div class="icon">🚕</div><h3>Taxi & Rides</h3><p>Bolt, Yandex Go</p></div>
    <div class="card"><div class="icon">🛡️</div><h3>Smart Escrow</h3><p>Secure P2P payments</p></div>
    <div class="card"><div class="icon">💰</div><h3>Wallet</h3><p>Balance & transfers</p></div>
    <div class="card"><div class="icon">🔧</div><h3>Handyman</h3><p>MisterMaster repairs</p></div>
    <div class="card"><div class="icon">💊</div><h3>Pharmacy</h3><p>Medicine delivery</p></div>
    <div class="card"><div class="icon">🏥</div><h3>Doctor</h3><p>Telemedicine booking</p></div>
    <div class="card"><div class="icon">💍</div><h3>Wedding</h3><p>Full event planning</p></div>
    <div class="card"><div class="icon">🏠</div><h3>Real Estate</h3><p>Buy, sell, rent</p></div>
    <div class="card"><div class="icon">🚗</div><h3>Auto Market</h3><p>Car trading + escrow</p></div>
    <div class="card"><div class="icon">🎬</div><h3>Cinema</h3><p>Movies & tickets</p></div>
    <div class="card"><div class="icon">📊</div><h3>Accounting</h3><p>Odoo ERP integration</p></div>
  </div>

  <div class="footer">
    <p>API: <a href="/api/intent">/api/intent</a> | Stats: <a href="/api/stats">/api/stats</a> | Health: <a href="/health">/health</a></p>
    <p style="margin-top:8px">© 2026 Alibabu Technologies • Azure AI Certified • <a href="https://alibabu.ge">alibabu.ge</a></p>
  </div>

  <script>
    let lang='en';
    function setLang(l){lang=l;document.querySelectorAll('.lang-btn').forEach(b=>b.classList.remove('active'));event.target.classList.add('active');
      document.getElementById('input').placeholder=l==='ka'?'ჩაწერეთ: "მომიტანე პიცა" ან "ტაქსი"':l==='ru'?'Введите: "Закажи пиццу" или "Вызови такси"':'Try: "Order pizza from Wolt"'}
    async function go(){
      const text=document.getElementById('input').value.trim();if(!text)return;
      document.getElementById('result').innerHTML='<div class="result-card"><p style="color:#f59e0b">🧠 Processing...</p></div>';
      try{const r=await fetch('/api/intent',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text,language:lang})});
        const d=await r.json();
        const icons={food_order:'🍽️',taxi:'🚕',escrow:'🛡️',wallet:'💰',handyman:'🔧',pharmacy:'💊',doctor:'🏥',wedding:'💍',real_estate:'🏠',auto:'🚗',cinema:'🎬',beauty:'💇',cleaning:'🧹',parking:'🅿️',gym:'🏋️',jobs:'💼',events:'🎪',loans:'🏦',courier:'📦',recommendation:'⭐',gift:'🎁',unknown:'🤔'};
        document.getElementById('result').innerHTML='<div class="result-card"><div class="cat"><span>'+(icons[d.category]||'🤔')+'</span><strong>'+d.category.replace('_',' ')+'</strong></div><div class="resp">'+d.voiceResponse+'</div><div class="meta"><span>⚡ '+d.processingMs+'ms</span><span>📊 '+(d.confidence*100).toFixed(0)+'% confidence</span><span>🔍 '+d.source+'</span><span>🌍 '+d.language+'</span></div></div>';
      }catch(e){document.getElementById('result').innerHTML='<div class="result-card"><p style="color:#ef4444">Error: '+e.message+'</p></div>'}}
  </script>
</body>
</html>`;

main();
