const { pdfToPng } = require('pdf-to-png-converter');

/**
 * Convert a PDF file to an array of PNG image buffers
 * Renders at 2.0x scale for better OCR quality using pdf-to-png-converter
 * 
 * @param {string} pdfPath - Absolute path to the PDF file
 * @returns {Promise<Buffer[]>} Array of PNG buffers, one per page
 */
async function convertPdfToImages(pdfPath) {
  try {
    const pngPages = await pdfToPng(pdfPath, {
      viewportScale: 2.0
    });
    
    console.log(`📄 PDF mein ${pngPages.length} page(s) convert hue`);
    
    return pngPages.map(page => page.content);
  } catch (error) {
    console.error('PDF conversion error:', error.message);
    throw new Error('PDF convert karne mein problem aa gayi. Please check karo ki file corrupt toh nahi hai.');
  }
}

module.exports = { convertPdfToImages };
