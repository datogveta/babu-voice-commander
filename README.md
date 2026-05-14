# 🎤 Babu Voice Commander

> **Multilingual AI Voice Agent for the Silk Road Super App** — powered by Azure AI Services & Gemini 2.5 Flash

![Azure AI](https://img.shields.io/badge/Azure_AI-Services-0078D4) ![Gemini](https://img.shields.io/badge/Gemini-2.5_Flash-4285F4) ![Languages](https://img.shields.io/badge/Languages-EN_|_KA_|_RU-22c55e) ![Categories](https://img.shields.io/badge/Categories-30+-f59e0b) ![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6)

## 🧠 What Is This?

Babu Voice Commander is an **AI-powered multilingual voice agent** that understands natural language commands in **English, Georgian (ქართული), and Russian** — routing user intents to 30+ service categories across the Alibabu Super App ecosystem.

### AI Architecture

```
┌──────────────┐     ┌────────────────────────────────────────────┐
│  User Voice  │────►│  Azure Speech Services (STT)               │
│  or Text     │     │  Auto-detect: EN / KA / RU                 │
└──────────────┘     └──────────────┬─────────────────────────────┘
                                    │
                     ┌──────────────▼─────────────────────────────┐
                     │  Intent Engine (2-Stage Pipeline)           │
                     │                                             │
                     │  Stage 1: Regex NLU  (<1ms, 55+ patterns)  │
                     │  ├── English patterns (30+ categories)      │
                     │  ├── Georgian patterns (ქართული)            │
                     │  └── Russian patterns (Русский)             │
                     │                                             │
                     │  Stage 2: Gemini 2.5 Flash (200-800ms)     │
                     │  └── Contextual AI with local knowledge     │
                     └──────────────┬─────────────────────────────┘
                                    │
                     ┌──────────────▼─────────────────────────────┐
                     │  Action Router                              │
                     │  ├── Deep Links (Wolt, Bolt, Glovo)        │
                     │  ├── In-App Navigation (30+ routes)        │
                     │  └── Azure TTS Response (Neural voices)     │
                     └────────────────────────────────────────────┘
```

## 🚀 Quick Start

```bash
git clone https://github.com/datogveta/babu-voice-commander.git
cd babu-voice-commander
npm install
cp .env.example .env
# Add your Gemini API key to .env
npm run dev
```

Open http://localhost:3000 — try the interactive demo!

## 📡 API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/intent` | POST | **Core** — Process text, return structured intent |
| `/api/intent/local` | POST | Fast regex-only detection (<1ms) |
| `/api/detect-language` | POST | Detect language (EN/KA/RU) |
| `/api/tts` | POST | Text-to-Speech via Azure Neural |
| `/api/stt` | POST | Speech-to-Text from audio buffer |
| `/api/ssml` | POST | Generate Azure SSML markup |
| `/api/session/create` | POST | Create conversation session |
| `/api/session/:id/command` | POST | Send command within session |
| `/api/session/:id` | GET | Get session state & history |
| `/api/stats` | GET | Global analytics & metrics |
| `/health` | GET | Service health check |

### Example Request
```bash
curl -X POST http://localhost:3000/api/intent \
  -H "Content-Type: application/json" \
  -d '{"text": "მომიტანე პიცა", "language": "ka"}'
```

### Example Response
```json
{
  "category": "food_order",
  "provider": "wolt",
  "action": "food_order",
  "query": "მომიტანე პიცა",
  "confidence": 0.85,
  "voiceResponse": "Opening food delivery. What would you like to order?",
  "language": "ka",
  "processingMs": 0,
  "source": "regex"
}
```

## 🌍 Supported Languages

| Language | Script | Example Command |
|----------|--------|----------------|
| 🇬🇧 English | Latin | "Order pizza from Wolt" |
| 🇬🇪 Georgian | Mkhedruli | "მომიტანე პიცა" |
| 🇷🇺 Russian | Cyrillic | "Закажи пиццу" |

## 🎯 30+ Service Categories

Food Delivery • Taxi • Escrow • Wallet • Handyman • Pharmacy • Cinema • Beauty • Cleaning • Parking • Cashout • Group Buy • Accounting • Wedding • Real Estate • Babysitter • Agriculture • Gaming • Tutor • Doctor • Auto Market • Restaurant • Gym • Events • Jobs • Loans • Courier • Gift • Recommendations • Navigation

## ☁️ Azure Deployment

Built for **Azure Marketplace** as a SaaS AI offering:
- **Azure Speech Services** — Neural TTS & STT
- **Azure Language Understanding** — CLU integration ready
- **Azure OpenAI** — GPT-4o fallback
- **Azure App Service** — Docker deployment
- **Azure Key Vault** — Secrets management
- **Entra ID** — Authentication

## 🐳 Docker

```bash
docker build -t babu-voice-commander .
docker run -p 3000:3000 --env-file .env babu-voice-commander
```

## 📜 License

MIT — © 2026 Alibabu Technologies
