import { GoogleGenerativeAI } from '@google/generative-ai';

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

let genAI = null;

function getGenAI() {
  if (!genAI) {
    if (!GEMINI_API_KEY) {
      throw new Error('Please define GEMINI_API_KEY in .env.local');
    }
    genAI = new GoogleGenerativeAI(GEMINI_API_KEY);
  }
  return genAI;
}

/**
 * Generate a diet plan based on user profile
 */
export async function generateDietPlan(profile) {
  const ai = getGenAI();
  const model = ai.getGenerativeModel({ model: 'gemini-1.5-flash' });

  const prompt = `You are an expert nutritionist and fitness coach. Based on the following user profile, generate a personalized weekly diet plan.

User Profile:
- Goal: ${profile.goal}
- Estimated BMI: ${profile.estimatedBMI || 'Not available'}
- Fitness Score: ${profile.fitnessScore || 'Not available'}
- Allergies/Restrictions: ${profile.allergies?.length ? profile.allergies.join(', ') : 'None'}

IMPORTANT: Respond ONLY with valid JSON in this exact structure:
{
  "dailyCalories": <number>,
  "macros": {
    "protein": <grams>,
    "carbs": <grams>,
    "fats": <grams>
  },
  "meals": [
    {
      "name": "Breakfast",
      "time": "8:00 AM",
      "foods": [
        { "item": "<food name>", "portion": "<portion size>", "calories": <number> }
      ]
    },
    {
      "name": "Morning Snack",
      "time": "10:30 AM",
      "foods": [...]
    },
    {
      "name": "Lunch",
      "time": "1:00 PM",
      "foods": [...]
    },
    {
      "name": "Afternoon Snack",
      "time": "4:00 PM",
      "foods": [...]
    },
    {
      "name": "Dinner",
      "time": "7:00 PM",
      "foods": [...]
    }
  ],
  "tips": ["<tip1>", "<tip2>", "<tip3>"],
  "hydrationGoalLiters": <number>
}`;

  const result = await model.generateContent(prompt);
  const text = result.response.text();

  // Extract JSON from the response
  const jsonMatch = text.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    throw new Error('Failed to parse AI diet plan response');
  }

  return JSON.parse(jsonMatch[0]);
}

/**
 * Generate a workout plan based on user profile
 */
export async function generateWorkoutPlan(profile) {
  const ai = getGenAI();
  const model = ai.getGenerativeModel({ model: 'gemini-1.5-flash' });

  const prompt = `You are an expert personal trainer. Based on the following user profile, generate a personalized weekly workout plan.

User Profile:
- Goal: ${profile.goal}
- Estimated BMI: ${profile.estimatedBMI || 'Not available'}
- Fitness Score: ${profile.fitnessScore || 'Not available'}
- Preferred Setting: ${profile.workoutSetting || 'Home & Gym'}

IMPORTANT: Respond ONLY with valid JSON in this exact structure:
{
  "weeklySchedule": [
    {
      "day": "Monday",
      "focus": "<muscle group or type>",
      "exercises": [
        {
          "name": "<exercise name>",
          "sets": <number>,
          "reps": "<reps or duration>",
          "restSeconds": <number>,
          "notes": "<optional tip>"
        }
      ],
      "estimatedDurationMinutes": <number>
    },
    ...for each day of the week (rest days should have "focus": "Rest" and empty exercises)
  ],
  "warmup": {
    "exercises": [
      { "name": "<exercise>", "duration": "<duration>" }
    ]
  },
  "cooldown": {
    "exercises": [
      { "name": "<exercise>", "duration": "<duration>" }
    ]
  },
  "tips": ["<tip1>", "<tip2>", "<tip3>"]
}`;

  const result = await model.generateContent(prompt);
  const text = result.response.text();

  const jsonMatch = text.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    throw new Error('Failed to parse AI workout plan response');
  }

  return JSON.parse(jsonMatch[0]);
}

/**
 * RAG Chatbot - context-aware fitness advice
 */
export async function chatWithContext(message, context) {
  const ai = getGenAI();
  const model = ai.getGenerativeModel({ model: 'gemini-1.5-flash' });

  const systemPrompt = `You are an AI fitness coach assistant. You have access to the user's current fitness plan and recent progress data. Use this context to provide personalized, actionable advice.

CONTEXT DATA:
${JSON.stringify(context, null, 2)}

RULES:
1. Be encouraging and supportive
2. Give specific, actionable advice based on their data
3. If they ask about modifying their plan, suggest changes but remind them these are suggestions
4. Keep responses concise but helpful (2-4 paragraphs max)
5. Use emojis sparingly for a friendly tone
6. If asked about medical conditions, advise consulting a healthcare professional

User message: ${message}`;

  const result = await model.generateContent(systemPrompt);
  return result.response.text();
}

/**
 * Generate progress insights from user data
 */
export async function generateProgressInsights(progressData, plan) {
  const ai = getGenAI();
  const model = ai.getGenerativeModel({ model: 'gemini-1.5-flash' });

  const prompt = `Analyze this user's fitness progress and provide insights.

Progress Data (last 7 days):
${JSON.stringify(progressData, null, 2)}

Current Plan Summary:
${JSON.stringify(plan, null, 2)}

Respond with JSON:
{
  "overallScore": <1-100>,
  "summary": "<2-3 sentence summary>",
  "strengths": ["<strength1>", "<strength2>"],
  "improvements": ["<area1>", "<area2>"],
  "motivationalMessage": "<encouraging message>"
}`;

  const result = await model.generateContent(prompt);
  const text = result.response.text();

  const jsonMatch = text.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    return {
      overallScore: 70,
      summary: 'Keep up the great work! Your consistency is improving.',
      strengths: ['Regular tracking', 'Staying hydrated'],
      improvements: ['Hit your calorie target more consistently', 'Get more sleep'],
      motivationalMessage: 'Every step forward counts! 💪',
    };
  }

  return JSON.parse(jsonMatch[0]);
}
