const express = require('express');
const { chatResponse } = require('../services/claude');
const { getSession } = require('../services/db');

const router = express.Router();

/**
 * POST /api/chat
 * Ask a question about filling the current form
 * 
 * Body: { sessionId, question, formType, filledFields }
 * Returns: { answer }
 */
router.post('/', async (req, res) => {
  try {
    const { sessionId, question, formType, filledFields } = req.body;

    if (!question || question.trim().length === 0) {
      return res.status(400).json({
        error: 'Koi sawaal toh poocho! Question field khaali hai.'
      });
    }

    // Try to get form type from session if not provided
    let resolvedFormType = formType;
    if (!resolvedFormType && sessionId) {
      const session = getSession(sessionId);
      if (session && session.form_type) {
        resolvedFormType = session.form_type;
      }
    }

    // Get chat response from Claude
    const answer = await chatResponse(resolvedFormType, question, filledFields);

    return res.status(200).json({ answer });

  } catch (error) {
    console.error('Chat error:', error.message);
    return res.status(500).json({
      error: error.message || 'Jawab dene mein problem aa gayi. Dobara try karo.'
    });
  }
});

module.exports = router;
