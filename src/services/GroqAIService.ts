/**
 * GroqAIService.ts
 * Real-time AI Air Quality & Health Intelligence powered by Groq Chat Completions API.
 */

const GROQ_ENDPOINT = 'https://api.groq.com/openai/v1/chat/completions';
const GROQ_DEFAULT_MODEL = 'openai/gpt-oss-20b';

export function getGroqApiKey(): string {
  const local = typeof window !== 'undefined' ? localStorage.getItem('pp_groq_api_key') : '';
  const envKey = import.meta.env.VITE_GROQ_API_KEY || '';
  return (local || envKey || '').trim();
}

export function hasGroqApiKey(): boolean {
  return getGroqApiKey().length > 0;
}

interface GroqMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

async function callGroqChat(
  messages: GroqMessage[],
  maxTokens = 450,
  temperature = 0.4
): Promise<string | null> {
  const apiKey = getGroqApiKey();
  if (!apiKey) return null;

  try {
    const res = await fetch(GROQ_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: GROQ_DEFAULT_MODEL,
        reasoning_effort: 'low',
        messages,
        max_tokens: maxTokens,
        temperature,
      }),
    });

    if (!res.ok) return null;
    const json = await res.json();
    const content = json?.choices?.[0]?.message?.content;
    return typeof content === 'string' && content.trim() ? content.trim() : null;
  } catch {
    return null;
  }
}

export interface AIBriefingContext {
  city: string;
  aqi: number;
  owmIndex?: number;
  owmLabel?: string;
  pm25?: number | null;
  pm10?: number | null;
  o3?: number | null;
  no2?: number | null;
  healthCondition?: string;
  allergies?: string;
  morningWalk?: string;
  age?: number;
}

export async function generateHealthBriefing(ctx: AIBriefingContext): Promise<string> {
  const systemPrompt =
    'You are PurePulse AI, a concise clinical environmental health assistant. Give practical, accurate guidance based strictly on the provided AQI/pollutant readings and user health profile. Respond in 3 short bullet points (each max 18 words, plain text starting with "- "). No markdown bolding or disclaimers.';

  const userPrompt = `City: ${ctx.city}
US AQI: ${ctx.aqi} (OWM ${ctx.owmIndex ?? '-'}/5 ${ctx.owmLabel ?? ''})
PM2.5: ${ctx.pm25 ?? 'N/A'} μg/m³, PM10: ${ctx.pm10 ?? 'N/A'} μg/m³, O3: ${ctx.o3 ?? 'N/A'}, NO2: ${ctx.no2 ?? 'N/A'}
User profile: age ${ctx.age ?? 'adult'}, condition "${ctx.healthCondition || 'None'}", allergies "${ctx.allergies || 'None'}", morning walk "${ctx.morningWalk || 'No'}".
Give 3 actionable air-safety recommendations for right now.`;

  const ai = await callGroqChat(
    [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt },
    ],
    420,
    0.35
  );

  if (ai) return ai;

  if (ctx.aqi <= 50) {
    return `- Air in ${ctx.city} is clean (AQI ${ctx.aqi}); outdoor exercise is safe now.\n- Keep rooms ventilated while PM2.5 remains low at ${ctx.pm25 ?? '--'} μg/m³.\n- Continue routine precautions if sensitive to pollen or dust.`;
  }
  if (ctx.aqi <= 100) {
    return `- Moderate air in ${ctx.city} (AQI ${ctx.aqi}); prefer light outdoor activity.\n- Sensitive profiles (${ctx.healthCondition || 'general'}) should avoid traffic-heavy roads.\n- Monitor hourly forecast before scheduling prolonged walks.`;
  }
  return `- Elevated pollution in ${ctx.city} (AQI ${ctx.aqi}); move workouts indoors.\n- Wear an N95 mask outdoors and run indoor HEPA filtration.\n- Keep rescue medication handy and limit exposure during peak hours.`;
}

export async function askPurePulseAI(question: string, ctx: AIBriefingContext): Promise<string> {
  const systemPrompt =
    'You are PurePulse AI, an expert hyperlocal air quality & respiratory health assistant. Answer the user concisely in 2-4 crisp sentences grounded in the live sensor data provided. Keep tone helpful, clear, and direct.';

  const userPrompt = `Live Context for ${ctx.city}:
- US AQI: ${ctx.aqi}, OpenWeather Scale: ${ctx.owmIndex ?? '-'}/5 (${ctx.owmLabel ?? 'N/A'})
- PM2.5: ${ctx.pm25 ?? 'N/A'} μg/m³, PM10: ${ctx.pm10 ?? 'N/A'} μg/m³, O3: ${ctx.o3 ?? 'N/A'} μg/m³, NO2: ${ctx.no2 ?? 'N/A'} μg/m³
- User Health Condition: ${ctx.healthCondition || 'None'}, Allergies: ${ctx.allergies || 'None'}

User Question: ${question}`;

  const ai = await callGroqChat(
    [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt },
    ],
    480,
    0.4
  );

  return (
    ai ||
    `Based on current readings in ${ctx.city} (AQI ${ctx.aqi}, PM2.5 ${ctx.pm25 ?? '--'} μg/m³), ${
      ctx.aqi <= 100
        ? 'outdoor activity is generally acceptable, though avoiding busy intersections is wise.'
        : 'limiting prolonged outdoor exertion and using an N95 mask outdoors is recommended.'
    }`
  );
}

export async function generateMLInsight(params: {
  city: string;
  cityWideAQI: number;
  dangerZones: number;
  totalStations: number;
  trend: string;
  horizonHours: number;
}): Promise<string> {
  const ai = await callGroqChat(
    [
      {
        role: 'system',
        content:
          'You are PurePulse ML Analyst. Summarize air pollution sensor network risk and near-term forecast in 2 concise sentences. Plain text only.',
      },
      {
        role: 'user',
        content: `City: ${params.city}, Avg AQI: ${params.cityWideAQI}, High-risk stations: ${params.dangerZones}/${params.totalStations}, Trend: ${params.trend}, Forecast horizon: ${params.horizonHours}h.`,
      },
    ],
    350,
    0.35
  );

  return (
    ai ||
    `${params.city} currently averages AQI ${params.cityWideAQI} across ${params.totalStations} stations with ${params.dangerZones} elevated risk zone(s) and a ${params.trend} trajectory over the ${params.horizonHours}-hour window.`
  );
}

export async function generateLongTermAdvisoryAI(params: {
  city: string;
  avgAQI: number;
  pm25: number;
  years: number;
  lifeImpactYears: number;
}): Promise<string> {
  const ai = await callGroqChat(
    [
      {
        role: 'system',
        content:
          'You are PurePulse Preventive Health AI. Provide a concise 2-sentence epidemiological interpretation and preventive focus based on the city AQLI metrics. Plain text only.',
      },
      {
        role: 'user',
        content: `City: ${params.city}, 7-day Avg AQI: ${params.avgAQI}, Avg PM2.5: ${params.pm25} μg/m³, Horizon: ${params.years} years, AQLI life expectancy impact: -${params.lifeImpactYears} years.`,
      },
    ],
    350,
    0.35
  );

  return (
    ai ||
    `Sustained PM2.5 levels around ${params.pm25} μg/m³ in ${params.city} drive an estimated ${params.lifeImpactYears}-year AQLI impact over ${params.years} years; prioritizing indoor HEPA filtration and low-pollution commute windows meaningfully reduces cumulative risk.`
  );
}
