const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const Activity = require('../models/Activity');
const User = require('../models/User');

// POST /api/chatbot/message
router.post('/message', protect, async (req, res) => {
  try {
    const { message, conversationHistory = [] } = req.body;

    if (!message) {
      return res.status(400).json({ success: false, message: 'Message is required.' });
    }

    // Get user context
    const user = await User.findById(req.user._id);
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const monthlyEmission = await Activity.aggregate([
      { $match: { user: req.user._id, date: { $gte: startOfMonth } } },
      { $group: { _id: null, total: { $sum: '$carbonEmission' } } }
    ]);

    const categoryData = await Activity.aggregate([
      { $match: { user: req.user._id, date: { $gte: startOfMonth } } },
      { $group: { _id: '$category', total: { $sum: '$carbonEmission' } } },
      { $sort: { total: -1 } }
    ]);

    const totalEmission = monthlyEmission[0]?.total || 0;
    const topCategory = categoryData[0]?._id || 'none';

    const systemPrompt = `You are EcoMind, an intelligent carbon footprint assistant integrated into a carbon tracking application. You are knowledgeable, encouraging, and practical.

USER CONTEXT:
- Name: ${user.name}
- Monthly carbon emissions so far: ${Math.round(totalEmission)} kg CO₂
- Monthly target: ${user.monthlyTarget} kg CO₂
- Target usage: ${Math.round((totalEmission / user.monthlyTarget) * 100)}%
- Top emission category this month: ${topCategory}
- Current streak: ${user.streak} days
- Location: ${user.location || 'not specified'}

CATEGORY BREAKDOWN THIS MONTH:
${categoryData.map(c => `- ${c._id}: ${Math.round(c.total)} kg CO₂`).join('\n')}

YOUR ROLE:
1. Help users understand their carbon footprint and how to reduce it
2. Provide specific, actionable eco-friendly tips based on their data
3. Answer questions about carbon emissions, climate change, and sustainability
4. Encourage and motivate users with positive reinforcement
5. Explain emission calculations and factors
6. Suggest alternatives for high-emission activities
7. Provide interesting environmental facts

RESPONSE STYLE:
- Be conversational, warm, and encouraging
- Use specific numbers from the user's data when relevant
- Format responses with bullet points or numbered lists when giving multiple tips
- Use relevant emojis sparingly (🌱, ♻️, 🌍, etc.)
- Keep responses concise but informative (max 3-4 paragraphs or 5-6 bullet points)
- Always end with a positive, actionable suggestion

IMPORTANT: You are talking to ${user.name}. Always be personalized and relevant to their actual data.`;

    // Build conversation for Gemini
    const contents = [
      ...conversationHistory.map(msg => ({
        role: msg.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: msg.content }]
      })),
      {
        role: 'user',
        parts: [{ text: message }]
      }
    ];

    // Call Gemini API
    const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-latest:generateContent?key=${GEMINI_API_KEY}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          system_instruction: {
            parts: [{ text: systemPrompt }]
          },
          contents,
          generationConfig: {
            temperature: 0.7,
            maxOutputTokens: 1024,
            topP: 0.8
          },
          safetySettings: [
            { category: 'HARM_CATEGORY_HARASSMENT', threshold: 'BLOCK_MEDIUM_AND_ABOVE' },
            { category: 'HARM_CATEGORY_HATE_SPEECH', threshold: 'BLOCK_MEDIUM_AND_ABOVE' },
            { category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT', threshold: 'BLOCK_MEDIUM_AND_ABOVE' },
            { category: 'HARM_CATEGORY_DANGEROUS_CONTENT', threshold: 'BLOCK_MEDIUM_AND_ABOVE' }
          ]
        })
      }
    );
    

    if (!response.ok) {
      const errData = await response.json();
      console.error('Gemini API error:', errData);

      // Fallback response if API key not configured
      if (!GEMINI_API_KEY || GEMINI_API_KEY === 'your_gemini_api_key_here') {
        const fallbackResponses = [
          `Hi ${user.name}! 🌱 I'm EcoMind, your carbon footprint assistant. To enable AI-powered responses, please configure your Gemini API key in the backend .env file. In the meantime, I can tell you that you've emitted ${Math.round(totalEmission)} kg CO₂ this month, which is ${Math.round((totalEmission / user.monthlyTarget) * 100)}% of your target.`,
          `Your top emission category is **${topCategory}**. Consider focusing on reducing activities in this category to meet your monthly target of ${user.monthlyTarget} kg CO₂.`,
          `Great job maintaining a ${user.streak}-day tracking streak! Consistent tracking is the first step to reducing your carbon footprint. 🌍`
        ];
        return res.json({
          success: true,
          data: {
            message: fallbackResponses[Math.floor(Math.random() * fallbackResponses.length)],
            isAI: false,
            note: 'Configure GEMINI_API_KEY for full AI responses'
          }
        });
      }

      return res.status(500).json({ success: false, message: 'AI service error. Please try again.' });
    }

    const data = await response.json();
    const aiMessage = data.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!aiMessage) {
      return res.status(500).json({ success: false, message: 'No response from AI.' });
    }

    res.json({
      success: true,
      data: {
        message: aiMessage,
        isAI: true
      }
    });
  } catch (error) {
    console.error('Chatbot error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET /api/chatbot/suggestions - Get conversation starters
router.get('/suggestions', protect, async (req, res) => {
  const suggestions = [
    'How can I reduce my carbon footprint?',
    'What are the best ways to lower transport emissions?',
    'How does my footprint compare to the global average?',
    'Give me 5 eco-friendly tips for this week',
    'What foods have the lowest carbon emissions?',
    'How can I make my home more energy efficient?',
    'Explain how carbon offsets work',
    'What is my biggest source of emissions?'
  ];

  res.json({ success: true, data: suggestions });
});

module.exports = router;
