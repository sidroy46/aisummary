import dotenv from 'dotenv';
dotenv.config();

import express from 'express';
import cors from 'cors';
import multer from 'multer';
import pdfParse from 'pdf-parse';

const app = express();
const port = process.env.PORT || 5000;

// Enable CORS and JSON parsing
app.use(cors());
app.use(express.json({ limit: '50mb' }));

// Set up Multer for in-memory file storage
const storage = multer.memoryStorage();
const upload = multer({
  storage: storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // Limit file size to 10MB
});

// Groq API Configuration
const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions';
const GROQ_API_KEY = process.env.GROQ_API_KEY;

if (!GROQ_API_KEY) {
  console.warn('WARNING: GROQ_API_KEY is not defined in the environment variables.');
}

/**
 * Helper to call Groq API
 */
async function callGroqAPI(messages, responseFormat = null) {
  const requestBody = {
    model: 'llama-3.3-70b-versatile',
    messages: messages,
    temperature: 0.3,
  };

  if (responseFormat) {
    requestBody.response_format = responseFormat;
  }

  const response = await fetch(GROQ_API_URL, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${GROQ_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(requestBody),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error?.message || `Groq API returned status ${response.status}`);
  }

  const data = await response.json();
  return data.choices[0].message.content;
}

/**
 * Route: POST /api/upload
 * Handles file upload, extracts text, and calls Groq to get a structured summary.
 */
app.post('/api/upload', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded.' });
    }

    let extractedText = '';
    const fileMimeType = req.file.mimetype;
    const fileName = req.file.originalname;

    console.log(`Received file: ${fileName} (${fileMimeType}, ${req.file.size} bytes)`);

    // 1. Extract text based on file type
    if (fileMimeType === 'application/pdf') {
      try {
        const pdfData = await pdfParse(req.file.buffer);
        extractedText = pdfData.text;
      } catch (pdfError) {
        console.error('PDF parsing error:', pdfError);
        return res.status(400).json({ error: 'Failed to parse PDF document. It might be corrupt or scanned without text.' });
      }
    } else if (fileMimeType === 'text/plain') {
      extractedText = req.file.buffer.toString('utf-8');
    } else {
      return res.status(400).json({ error: 'Unsupported file type. Please upload a PDF or plain text (.txt) file.' });
    }

    // Clean up text slightly to save tokens
    extractedText = extractedText.replace(/\s+/g, ' ').trim();

    if (!extractedText || extractedText.length < 10) {
      return res.status(400).json({ error: 'The document seems to be empty or contains insufficient readable text.' });
    }

    console.log(`Extracted ${extractedText.length} characters of text. Generating summary...`);

    // 2. Build instructions for Groq
    const systemPrompt = `You are a professional document summarization assistant. Your task is to provide detailed, easy-to-understand explanations of the provided document.
You must respond with a JSON object containing the following keys:
- overview (string): A brief, 2-sentence high-level summary.
- keyTakeaways (array of objects): 3 to 7 core bullet points. Each object should have:
  - title (string): A short, bold headline for the takeaway.
  - detail (string): A concise explanation of the takeaway.
- sections (array of objects): Detailed, structured explanations of the main topics in the document. Each object should have:
  - title (string): Heading for the topic.
  - content (string): Detailed explanation of the topic (can contain markdown formatting, bullet points, or paragraphs).
- readingTime (number): Estimated reading time in minutes.

Do not include any markdown code blocks, backticks, or explanation wrapper around the JSON. Your response must be parsed directly as JSON.`;

    const userPrompt = `Summarize the following document.

Document Name: ${fileName}
Document Text:
${extractedText.substring(0, 100000)}

JSON Response:`;

    const messages = [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt }
    ];

    // 3. Request JSON completion from Groq
    const groqResponse = await callGroqAPI(messages, { type: 'json_object' });
    
    // Parse the JSON string from Groq to verify structure
    let structuredSummary;
    try {
      structuredSummary = JSON.parse(groqResponse);
    } catch (parseError) {
      console.error('Failed to parse Groq response as JSON. Raw response:', groqResponse);
      throw new Error('AI returned an invalid response format. Please try again.');
    }

    // 4. Return results, including the extracted text for the chat context
    res.json({
      fileName,
      charCount: extractedText.length,
      summary: structuredSummary,
      extractedText: extractedText
    });

  } catch (error) {
    console.error('Upload & summary process error:', error);
    res.status(500).json({ error: error.message || 'An internal error occurred during summary generation.' });
  }
});

/**
 * Route: POST /api/chat
 * Handles Q&A about the document's content.
 */
app.post('/api/chat', async (req, res) => {
  try {
    const { documentText, messages } = req.body;

    if (!documentText) {
      return res.status(400).json({ error: 'Document context is required for chat Q&A.' });
    }
    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ error: 'Chat messages are required.' });
    }

    console.log(`Received Q&A request. Messages count: ${messages.length}`);

    const systemPrompt = `You are a helpful and intelligent AI document assistant.
You are assisting the user in understanding a document. Answer their questions accurately based on the provided document text.
If the answer can be found in the document, summarize and explain it clearly.
If the answer is NOT in the document, use your general knowledge to answer, but make sure to state clearly that this information is not found in the document.
Keep your answers clear, concise, and structured (using bullet points or bold text where appropriate) to be easy to read.

Here is the document context:
-----
${documentText.substring(0, 100000)}
-----`;

    const groqMessages = [
      { role: 'system', content: systemPrompt },
      ...messages
    ];

    const reply = await callGroqAPI(groqMessages);
    res.json({ reply });

  } catch (error) {
    console.error('Chat Q&A process error:', error);
    res.status(500).json({ error: error.message || 'An internal error occurred during Q&A processing.' });
  }
});

// Conditionally listen only when running locally (not on Vercel serverless)
if (process.env.NODE_ENV !== 'production') {
  app.listen(port, () => {
    console.log(`Backend server is running locally on http://localhost:${port}`);
  });
}

// Export the Express app instance for Vercel
export default app;
