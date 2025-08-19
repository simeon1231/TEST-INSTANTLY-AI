import OpenAI from 'openai';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

let openai = null;
if (process.env.OPENAI_API_KEY) {
  openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
  });
}

// In-memory storage for emails
let emails = [];
let nextId = 1;

export default async function routes(fastify, options) {
  // Enable CORS
  fastify.register(import('@fastify/cors'), {
    origin: 'http://localhost:3000',
    credentials: true
  });

  // Get all emails
  fastify.get('/api/emails', async (request, reply) => {
    try {
      return { emails: emails.sort((a, b) => new Date(b.created_at) - new Date(a.created_at)) };
    } catch (error) {
      reply.code(500).send({ error: 'Failed to fetch emails' });
    }
  });

  // Get single email
  fastify.get('/api/emails/:id', async (request, reply) => {
    try {
      const { id } = request.params;
      const email = emails.find(e => e.id === parseInt(id));
      if (!email) {
        return reply.code(404).send({ error: 'Email not found' });
      }
      return { email };
    } catch (error) {
      reply.code(500).send({ error: 'Failed to fetch email' });
    }
  });

  // Create new email
  fastify.post('/api/emails', async (request, reply) => {
    try {
      const { to, cc, bcc, subject, body } = request.body;
      const email = {
        id: nextId++,
        to,
        cc,
        bcc,
        subject,
        body,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };
      emails.push(email);
      return { email };
    } catch (error) {
      reply.code(500).send({ error: 'Failed to create email' });
    }
  });

  // AI Email Generation with Streaming
  fastify.post('/api/ai/generate-email', async (request, reply) => {
    try {
      const { prompt } = request.body;
      
      if (!prompt) {
        return reply.code(400).send({ error: 'Prompt is required' });
      }

      if (!openai) {
        return reply.code(400).send({ 
          error: 'OpenAI API key not configured. Please add your OpenAI API key to the .env file for AI email generation functionality.' 
        });
      }

      // Step 1: Router Assistant - Analyze input and classify
      const routerResponse = await openai.chat.completions.create({
        model: "gpt-3.5-turbo",
        messages: [
          {
            role: "system",
            content: `You are a router assistant specialized in email classification. Analyze the user's email request and classify it into one of two categories:

1. "sales" - for sales-related emails, business proposals, product introductions, marketing outreach, partnership opportunities, lead generation, promotional content, business development, client acquisition

2. "followup" - for follow-up emails, checking in, polite reminders, status updates, meeting follow-ups, thank you emails, gentle nudges, relationship maintenance

Consider keywords and context. If the email mentions business opportunities, sales, partnerships, or promotional content, classify as "sales". If it's about following up, checking in, or maintaining relationships, classify as "followup".

Respond with only the category name: "sales" or "followup"`
          },
          {
            role: "user",
            content: prompt
          }
        ],
        temperature: 0.1,
        max_tokens: 10
      });

      const category = routerResponse.choices[0].message.content.trim().toLowerCase();
      
      // Step 2: Specialized Assistant - Generate email content
      let systemPrompt = '';
      if (category === 'sales') {
        systemPrompt = `You are a Sales Assistant specialized in generating concise, impactful sales emails.

REQUIREMENTS:
- Keep the email under 40 words total (readable in under 10 seconds)
- Maximum 7-10 words per sentence
- Professional and engaging tone
- Clear call-to-action
- Tailored to the recipient's business context

Return a JSON object with exactly this format:
{
  "subject": "Brief, compelling subject line",
  "body": "Concise email body with proper formatting"
}`;
      } else {
        systemPrompt = `You are a Follow-up Assistant specialized in generating polite, friendly follow-up emails.

REQUIREMENTS:
- Professional yet warm tone
- Non-intrusive and respectful
- Clear purpose for following up
- Encourages response without being pushy
- Maintains relationship

Return a JSON object with exactly this format:
{
  "subject": "Appropriate follow-up subject line",
  "body": "Polite follow-up email body with proper formatting"
}`;
      }

      const emailResponse = await openai.chat.completions.create({
        model: "gpt-3.5-turbo",
        messages: [
          {
            role: "system",
            content: systemPrompt
          },
          {
            role: "user",
            content: `Generate a ${category} email based on this request: "${prompt}"`
          }
        ],
        temperature: 0.7,
        max_tokens: 300
      });

      const emailContent = emailResponse.choices[0].message.content;
      let parsedContent;
      
      try {
        parsedContent = JSON.parse(emailContent);
      } catch (e) {
        // Fallback if JSON parsing fails - create structured content
        const lines = emailContent.split('\n').filter(line => line.trim());
        parsedContent = {
          subject: lines[0] || "Generated Email",
          body: lines.slice(1).join('\n') || emailContent
        };
      }

      return {
        category,
        email: parsedContent,
        router_assistant: "Router assistant classified this as a " + category + " email",
        specialized_assistant: category === 'sales' ? 'Sales Assistant' : 'Follow-up Assistant'
      };
    } catch (error) {
      console.error('AI generation error:', error);
      reply.code(500).send({ error: 'Failed to generate email: ' + error.message });
    }
  });

  // Streaming AI Email Generation
  fastify.post('/api/ai/generate-email-stream', async (request, reply) => {
    try {
      const { prompt } = request.body;
      
      if (!prompt) {
        return reply.code(400).send({ error: 'Prompt is required' });
      }

      if (!openai) {
        return reply.code(400).send({ 
          error: 'OpenAI API key not configured. Please add your OpenAI API key to the .env file for AI email generation functionality.' 
        });
      }

      // Set headers for streaming
      reply.raw.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
        'Access-Control-Allow-Origin': 'http://localhost:3000',
        'Access-Control-Allow-Credentials': 'true'
      });

      // Step 1: Router Assistant
      reply.raw.write(`data: ${JSON.stringify({ type: 'router', message: 'Analyzing email type...' })}\n\n`);
      
      const routerResponse = await openai.chat.completions.create({
        model: "gpt-3.5-turbo",
        messages: [
          {
            role: "system",
            content: `You are a router assistant specialized in email classification. Analyze the user's email request and classify it into one of two categories:

1. "sales" - for sales-related emails, business proposals, product introductions, marketing outreach, partnership opportunities, lead generation, promotional content, business development, client acquisition

2. "followup" - for follow-up emails, checking in, polite reminders, status updates, meeting follow-ups, thank you emails, gentle nudges, relationship maintenance

Consider keywords and context. If the email mentions business opportunities, sales, partnerships, or promotional content, classify as "sales". If it's about following up, checking in, or maintaining relationships, classify as "followup".

Respond with only the category name: "sales" or "followup"`
          },
          {
            role: "user",
            content: prompt
          }
        ],
        temperature: 0.1,
        max_tokens: 10
      });

      const category = routerResponse.choices[0].message.content.trim().toLowerCase();
      
      reply.raw.write(`data: ${JSON.stringify({ type: 'category', category, message: `Classified as ${category} email` })}\n\n`);

      // Step 2: Specialized Assistant with Streaming
      reply.raw.write(`data: ${JSON.stringify({ type: 'generating', message: `Generating ${category} email...` })}\n\n`);

      const stream = await openai.chat.completions.create({
        model: "gpt-3.5-turbo",
        messages: [
          {
            role: "system",
            content: category === 'sales' 
              ? `You are a Sales Assistant. Generate a concise sales email under 40 words total. Return JSON with "subject" and "body" fields.`
              : `You are a Follow-up Assistant. Generate a polite follow-up email. Return JSON with "subject" and "body" fields.`
          },
          {
            role: "user",
            content: `Generate a ${category} email based on: "${prompt}"`
          }
        ],
        temperature: 0.7,
        stream: true
      });

      let fullResponse = '';
      for await (const chunk of stream) {
        const content = chunk.choices[0]?.delta?.content || '';
        fullResponse += content;
        
        if (content) {
          reply.raw.write(`data: ${JSON.stringify({ type: 'content', content })}\n\n`);
        }
      }

      // Parse the final response
      let parsedContent;
      try {
        parsedContent = JSON.parse(fullResponse);
      } catch (e) {
        const lines = fullResponse.split('\n').filter(line => line.trim());
        parsedContent = {
          subject: lines[0] || "Generated Email",
          body: lines.slice(1).join('\n') || fullResponse
        };
      }

      reply.raw.write(`data: ${JSON.stringify({ type: 'complete', email: parsedContent, category })}\n\n`);
      reply.raw.end();

    } catch (error) {
      console.error('Streaming AI generation error:', error);
      reply.raw.write(`data: ${JSON.stringify({ type: 'error', error: error.message })}\n\n`);
      reply.raw.end();
    }
  });

  fastify.get('/ping', async (request, reply) => {
    return 'pong\n';
  });
}
