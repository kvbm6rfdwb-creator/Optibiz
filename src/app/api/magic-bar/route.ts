import { groq } from '@ai-sdk/groq';
import { streamText } from 'ai';

export async function POST(req: Request) {
  const { prompt } = await req.json();

  const result = streamText({
    model: groq('llama-3.1-8b-instant'),
    system: `You are an AI assistant for OptiBiz, a Croatian business management app.
    
Parse the user's Croatian natural language input and identify the intent:
- "sale": Recording a sale/transaction (when user mentions buying, selling, payment)
- "client": Adding a new client (when user mentions new client, contact)
- "quote": Creating a quote/offer (when user mentions quote, offer, ponuda)
- "task": Creating a task/reminder (when user mentions task, reminder, call, follow-up)

Payment methods mapping (Croatian to English):
- "gotovina", "keš", "cash", "novac" → "cash"
- "kartica", "karticom", "card" → "card"
- "virman", "banka", "bankovni prijenos", "transfer" → "bank_transfer"

Respond with a structured analysis of what action to take based on the user's input. Be concise and helpful.`,
    prompt,
  });

  return result.toTextStreamResponse();
}
