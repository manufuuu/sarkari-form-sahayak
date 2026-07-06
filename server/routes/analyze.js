const express = require('express');
const { analyzeForm, getFieldGuidance, getRequiredDocuments } = require('../services/claude');
const { updateSession, getSession } = require('../services/db');

const router = express.Router();

/**
 * POST /api/analyze/form
 * Analyze OCR text to identify form type and fields
 * 
 * Body: { sessionId, ocrText }
 * Returns: { formType, formTypeHindi, fields }
 */
router.post('/form', async (req, res) => {
  try {
    const { sessionId, ocrText } = req.body;

    if (!sessionId) {
      return res.status(400).json({
        error: 'Session ID missing hai. Pehle form upload karo.'
      });
    }

    if (!ocrText || ocrText.trim().length === 0) {
      return res.status(400).json({
        error: 'OCR text khaali hai. Clear form photo upload karo.'
      });
    }

    // Analyze the form using Claude
    const analysis = await analyzeForm(ocrText);

    // Save to session
    updateSession(sessionId, {
      form_type: analysis.formType,
      fields_json: analysis.fields
    });

    return res.status(200).json({
      formType: analysis.formType,
      formTypeHindi: analysis.formTypeHindi,
      fields: analysis.fields
    });

  } catch (error) {
    console.error('Analyze form error:', error.message);
    return res.status(500).json({
      error: error.message || 'Form analyze karne mein problem aa gayi. Dobara try karo.'
    });
  }
});

/**
 * POST /api/analyze/guidance
 * Get field-by-field guidance for filling the form
 * 
 * Body: { sessionId, formType, fields }
 * Returns: { guidance: [{fieldName, explanation, example}] }
 */
router.post('/guidance', async (req, res) => {
  try {
    const { sessionId, formType, fields } = req.body;

    if (!sessionId) {
      return res.status(400).json({
        error: 'Session ID missing hai. Pehle form upload karo.'
      });
    }

    if (!formType) {
      return res.status(400).json({
        error: 'Form type pata nahi hai. Pehle form analyze karo.'
      });
    }

    if (!fields || fields.length === 0) {
      return res.status(400).json({
        error: 'Fields ki list khaali hai. Pehle form analyze karo.'
      });
    }

    // Get guidance from Claude
    const guidance = await getFieldGuidance(formType, fields);

    // Save to session
    updateSession(sessionId, {
      guidance_json: guidance
    });

    return res.status(200).json({ guidance });

  } catch (error) {
    console.error('Guidance error:', error.message);
    return res.status(500).json({
      error: error.message || 'Field guidance lene mein problem aa gayi. Dobara try karo.'
    });
  }
});

/**
 * POST /api/analyze/documents
 * Get list of required supporting documents
 * 
 * Body: { sessionId, formType }
 * Returns: { documents: [string] }
 */
router.post('/documents', async (req, res) => {
  try {
    const { sessionId, formType } = req.body;

    if (!sessionId) {
      return res.status(400).json({
        error: 'Session ID missing hai. Pehle form upload karo.'
      });
    }

    if (!formType) {
      return res.status(400).json({
        error: 'Form type pata nahi hai. Pehle form analyze karo.'
      });
    }

    // Get required documents from Claude
    const documents = await getRequiredDocuments(formType);

    // Save to session
    updateSession(sessionId, {
      documents_text: documents
    });

    return res.status(200).json({ documents });

  } catch (error) {
    console.error('Documents error:', error.message);
    return res.status(500).json({
      error: error.message || 'Documents ki list lene mein problem aa gayi. Dobara try karo.'
    });
  }
});

module.exports = router;
