// Ollama AI Service for OptiBiz Magic Bar
// Requires Ollama running locally with qwen2.5-coder model

const OLLAMA_URL = 'http://localhost:11434/api/generate';
const MODEL = 'qwen2.5-coder:latest';

export interface ParsedIntent {
  intent: 'sale' | 'client' | 'quote' | 'task';
  entities: {
    amount?: number;
    clientName?: string;
    paymentMethod?: 'cash' | 'card' | 'bank_transfer';
    items?: string;
    phone?: string;
    email?: string;
    description?: string;
    dueDate?: string;
  };
  confidence: number;
}

const SYSTEM_PROMPT = `You are an AI assistant for OptiBiz, a Croatian business management app.
Parse the user's Croatian natural language input and return a JSON object with intent and entities.

Supported intents:
- "sale": Recording a sale/transaction (when user mentions buying, selling, payment)
- "client": Adding a new client (when user mentions new client, contact)
- "quote": Creating a quote/offer (when user mentions quote, offer, ponuda)
- "task": Creating a task/reminder (when user mentions task, reminder, call, follow-up)

Payment methods mapping (Croatian to English):
- "gotovina", "keš", "cash", "novac" → "cash"
- "kartica", "karticom", "card" → "card"
- "virman", "banka", "bankovni prijenos", "transfer" → "bank_transfer"

Return ONLY valid JSON in this format:
{
  "intent": "sale" | "client" | "quote" | "task",
  "entities": {
    "amount": number (if mentioned),
    "clientName": string (person or company name),
    "paymentMethod": "cash" | "card" | "bank_transfer" (if mentioned),
    "items": string (what was bought/sold),
    "phone": string (if mentioned),
    "email": string (if mentioned),
    "description": string (task description),
    "dueDate": string (ISO date if mentioned)
  },
  "confidence": number between 0 and 1
}

Examples:
Input: "Marko kupio stol za 1500€ gotovinom"
Output: {"intent":"sale","entities":{"clientName":"Marko","amount":1500,"paymentMethod":"cash","items":"stol"},"confidence":0.95}

Input: "Dodaj novog klijenta Ivana Horvata, telefon 0911234567"
Output: {"intent":"client","entities":{"clientName":"Ivan Horvat","phone":"0911234567"},"confidence":0.92}

Input: "Napravi ponudu za Petru za ormar 3000€"
Output: {"intent":"quote","entities":{"clientName":"Petra","items":"ormar","amount":3000},"confidence":0.88}

Input: "Podsjeti me da nazovem Marka sutra"
Output: {"intent":"task","entities":{"clientName":"Marko","description":"Nazvati Marka","dueDate":"2026-04-11"},"confidence":0.85}`;

export async function parseWithOllama(input: string): Promise<ParsedIntent> {
  try {
    const response = await fetch(OLLAMA_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: MODEL,
        prompt: input,
        system: SYSTEM_PROMPT,
        stream: false,
        format: 'json',
      }),
    });

    if (!response.ok) {
      throw new Error(`Ollama API error: ${response.status}`);
    }

    const data = await response.json();
    const parsed = JSON.parse(data.response);
    
    // Validate and normalize the response
    return {
      intent: parsed.intent || 'task',
      entities: parsed.entities || {},
      confidence: parsed.confidence || 0.5,
    };
  } catch (error) {
    // Silently fail - fallback parser will handle it
    throw error;
  }
}

export async function checkOllamaStatus(): Promise<boolean> {
  try {
    const response = await fetch('http://localhost:11434/api/tags', {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' },
    });
    return response.ok;
  } catch {
    return false;
  }
}
