const Anthropic = require('@anthropic-ai/sdk').default;
const { GoogleGenerativeAI } = require('@google/generative-ai');

let anthropicClient = null;
let geminiClient = null;

// Initialize clients based on available environment keys
if (process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'your_gemini_key_here') {
  try {
    geminiClient = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    console.log('🌟 Google Gemini API Client initialized successfully!');
  } catch (e) {
    console.error('Gemini Init Error:', e.message);
  }
}

if (process.env.ANTHROPIC_API_KEY && process.env.ANTHROPIC_API_KEY !== 'your_api_key_here') {
  try {
    anthropicClient = new Anthropic({
      apiKey: process.env.ANTHROPIC_API_KEY
    });
    console.log('🌟 Anthropic Claude API Client initialized successfully!');
  } catch (e) {
    console.error('Anthropic Init Error:', e.message);
  }
}

if (!geminiClient && !anthropicClient) {
  console.warn('⚠️  No active AI API Key found in env (.env)! Claude and Gemini calls will fail.');
}

/**
 * Unified helper to query the active AI model (Gemini or Claude)
 * 
 * @param {string} systemPrompt - Instructions for the model's behavior/role
 * @param {string} userMessage - User input / form context
 * @param {boolean} jsonMode - Set true to enforce JSON responses
 * @returns {Promise<string>} Response text from the model
 */
async function callAI(systemPrompt, userMessage, jsonMode = false) {
  if (geminiClient) {
    // Primary: Google Gemini (Free tier available)
    const model = geminiClient.getGenerativeModel({
      model: 'gemini-1.5-flash',
      systemInstruction: systemPrompt
    });

    const result = await model.generateContent({
      contents: [{ role: 'user', parts: [{ text: userMessage }] }],
      generationConfig: jsonMode ? { responseMimeType: 'application/json' } : undefined
    });

    return result.response.text();
  } else if (anthropicClient) {
    // Fallback: Anthropic Claude (Paid account)
    const response = await anthropicClient.messages.create({
      model: 'claude-sonnet-4-6-20250214',
      max_tokens: jsonMode ? 4096 : 1024,
      system: systemPrompt,
      messages: [{ role: 'user', content: userMessage }]
    });

    return response.content[0].text;
  } else {
    throw new Error('AI API Key set nahi hai! .env file mein ANTHROPIC_API_KEY ya GEMINI_API_KEY set karein.');
  }
}

/**
 * Helper to parse JSON from AI's response, handling potential markdown code blocks
 * @param {string} text - Response text
 * @returns {any} Parsed JSON
 */
function parseAIJSON(text) {
  let cleaned = text.trim();

  // Strip markdown code block wrappers if present
  if (cleaned.startsWith('```json')) {
    cleaned = cleaned.slice(7);
  } else if (cleaned.startsWith('```')) {
    cleaned = cleaned.slice(3);
  }

  if (cleaned.endsWith('```')) {
    cleaned = cleaned.slice(0, -3);
  }

  cleaned = cleaned.trim();
  return JSON.parse(cleaned);
}

/**
 * Analyze a government form's OCR text to identify form type and fields
 * 
 * @param {string} ocrText - The OCR-extracted text from the form
 * @returns {Promise<{formType: string, formTypeHindi: string, fields: Array<{fieldName: string, fieldNameHindi: string}>}>}
 */
async function analyzeForm(ocrText) {
  try {
    if (!ocrText || ocrText.trim().length === 0) {
      throw new Error('OCR text is empty.');
    }

    const systemPrompt = "You are analyzing an Indian government form. Identify: (1) what type of form this is, (2) list every field that needs to be filled, in the order they appear. Return the result as clean JSON only, no markdown formatting: {formType: string, formTypeHindi: string, fields: [{fieldName: string, fieldNameHindi: string}]}";
    const responseText = await callAI(systemPrompt, ocrText, true);
    return parseAIJSON(responseText);
  } catch (error) {
    console.error('Form analysis error:', error.message);
    if (error.message.includes('empty') || error.message.includes('API Key')) {
      throw error;
    }
    throw new Error('Form analyze karne mein problem aa gayi. Details: ' + error.message);
  }
}

/**
 * Get field-by-field guidance for filling a form
 * 
 * @param {string} formType - Type of the form
 * @param {Array<{fieldName: string, fieldNameHindi: string}>} fields - List of fields
 * @returns {Promise<Array<{fieldName: string, explanation: string, example: string}>>}
 */
async function getFieldGuidance(formType, fields) {
  try {
    if (!fields || fields.length === 0) {
      throw new Error('Fields list is empty.');
    }

    const systemPrompt = `You are helping a Hindi-speaking user fill an Indian government form. For each field listed below from a '${formType}' form, explain in simple Hinglish (Roman Hindi mixed with English): (1) what should be written here, (2) give one realistic example. Keep each field explanation under 3 sentences. Be warm and simple, like explaining to someone filling this for the first time. Return as JSON array: [{fieldName: string, explanation: string, example: string}]. Return JSON only, no markdown.`;
    const responseText = await callAI(systemPrompt, JSON.stringify(fields), true);
    return parseAIJSON(responseText);
  } catch (error) {
    console.error('Field guidance error:', error.message);
    if (error.message.includes('empty') || error.message.includes('API Key')) {
      throw error;
    }
    throw new Error('Field guidance lene mein problem aa gayi. Details: ' + error.message);
  }
}

/**
 * Get list of required supporting documents for a form type
 * 
 * @param {string} formType - Type of the form
 * @returns {Promise<string[]>} Array of document descriptions in Hinglish
 */
async function getRequiredDocuments(formType) {
  try {
    if (!formType) {
      throw new Error('Form type is required.');
    }

    const systemPrompt = `List the supporting documents typically required to submit a '${formType}' form in India. Return as a simple Hinglish (Roman Hindi mixed with English) bullet list. Each bullet should be clear and simple. Return as JSON array of strings. Return JSON only, no markdown.`;
    const responseText = await callAI(systemPrompt, `What documents are needed for ${formType}?`, true);
    return parseAIJSON(responseText);
  } catch (error) {
    console.error('Documents list error:', error.message);
    if (error.message.includes('required') || error.message.includes('API Key')) {
      throw error;
    }
    throw new Error('Documents list load karne mein problem aa gayi. Details: ' + error.message);
  }
}

/**
 * Get a chat response for a user's question about filling a specific form
 * 
 * @param {string} formType - Type of the form being filled
 * @param {string} question - User's question
 * @param {object} filledFields - Fields the user has already filled (optional context)
 * @returns {Promise<string>} Answer in Hinglish
 */
async function chatResponse(formType, question, filledFields) {
  try {
    if (!question || question.trim().length === 0) {
      throw new Error('Question is empty.');
    }

    const formContext = formType || 'Indian government form';
    let userMessage = question;

    if (filledFields && Object.keys(filledFields).length > 0) {
      userMessage += `\n\nUser ne ye fields already fill kiye hain: ${JSON.stringify(filledFields)}`;
    }

    const systemPrompt = `You are a helpful assistant answering questions about filling this specific Indian government form: ${formContext}. Answer in simple Hinglish (Roman Hindi mixed with English), keep responses short and practical. Maximum 3-4 sentences.`;
    return await callAI(systemPrompt, userMessage, false);
  } catch (error) {
    console.error('Chat response error:', error.message);
    if (error.message.includes('empty') || error.message.includes('API Key')) {
      throw error;
    }
    throw new Error('Chat reply create karne mein problem aa gayi. Details: ' + error.message);
  }
}

module.exports = {
  analyzeForm,
  getFieldGuidance,
  getRequiredDocuments,
  chatResponse
};
