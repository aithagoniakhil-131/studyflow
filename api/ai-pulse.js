// Server-Side Live AI Research & Learning Brief Endpoint
// Queries real live sources (Hacker News Algolia, arXiv, GitHub, and Gemini Synthesis)
// and returns verified summaries + direct links.

const PRIMARY_MODEL = 'gemini-2.5-flash';
const FALLBACK_MODEL = 'gemini-flash-latest';

const getConfiguredKeys = () => {
  const candidates = [
    process.env.GEMINI_API_KEY,
    process.env.GEMINI_API_KEY_1,
    process.env.GEMINI_API_KEY_2,
    process.env.GEMINI_API_KEY_3
  ];
  const valid = [];
  for (const k of candidates) {
    if (k && typeof k === 'string' && k.trim().length > 0 && !valid.includes(k.trim())) {
      valid.push(k.trim());
    }
  }
  return valid;
};

const fetchWithTimeout = async (url, options = {}, timeoutMs = 7000) => {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...options, signal: controller.signal });
    return res;
  } finally {
    clearTimeout(id);
  }
};

// 1. Live Hacker News AI Stories
async function fetchHackerNews(topic) {
  const query = topic ? `${topic} AI` : 'AI LLM OpenAI Anthropic Google DeepMind';
  const sevenDaysAgoSec = Math.floor((Date.now() - 7 * 24 * 60 * 60 * 1000) / 1000);
  const url = `https://hn.algolia.com/api/v1/search?query=${encodeURIComponent(query)}&tags=story&numericFilters=created_at_i>${sevenDaysAgoSec},points>15&hitsPerPage=8`;

  const res = await fetchWithTimeout(url);
  if (!res.ok) return [];
  const data = await res.json();
  return (data.hits || [])
    .filter(h => h.title && (h.url || h.objectID))
    .slice(0, 6)
    .map(h => ({
      source: 'Hacker News',
      title: h.title,
      url: h.url || `https://news.ycombinator.com/item?id=${h.objectID}`,
      publishedAt: h.created_at,
      meta: `${h.points || 0} pts • ${h.num_comments || 0} comments`,
      snippet: h.story_text ? h.story_text.replace(/<[^>]+>/g, ' ').slice(0, 260) : `Trending discussion on Hacker News (${h.points || 0} upvotes).`
    }));
}

// 2. Live arXiv AI/CS Papers
async function fetchArxiv(topic) {
  const cleanTopic = (topic || '').replace(/[^a-zA-Z0-9\s-]/g, ' ').trim();
  const searchQuery = cleanTopic
    ? `all:${encodeURIComponent(cleanTopic)} AND (cat:cs.AI OR cat:cs.LG OR cat:cs.CL)`
    : `cat:cs.AI OR cat:cs.LG OR cat:cs.CL`;
  const url = `https://export.arxiv.org/api/query?search_query=${searchQuery}&sortBy=submittedDate&sortOrder=descending&max_results=5`;

  const res = await fetchWithTimeout(url, { headers: { 'User-Agent': 'StudyFlow-ResearchBot/1.0' } });
  if (!res.ok) return [];
  const xml = await res.text();

  const entries = [];
  const entryRegex = /<entry>([\s\S]*?)<\/entry>/g;
  let match;
  while ((match = entryRegex.exec(xml)) !== null) {
    const block = match[1];
    const titleMatch = block.match(/<title>([\s\S]*?)<\/title>/);
    const idMatch = block.match(/<id>([\s\S]*?)<\/id>/);
    const summaryMatch = block.match(/<summary>([\s\S]*?)<\/summary>/);
    const publishedMatch = block.match(/<published>([\s\S]*?)<\/published>/);

    if (titleMatch && idMatch) {
      const title = titleMatch[1].replace(/\s+/g, ' ').trim();
      const rawUrl = idMatch[1].trim().replace('http://', 'https://');
      const summary = summaryMatch ? summaryMatch[1].replace(/\s+/g, ' ').trim().slice(0, 300) : '';
      entries.push({
        source: 'arXiv Research',
        title,
        url: rawUrl,
        publishedAt: publishedMatch ? publishedMatch[1].trim() : new Date().toISOString(),
        meta: 'Research Paper',
        snippet: summary
      });
    }
  }
  return entries.slice(0, 4);
}

// 3. Live GitHub Open-Source AI Repositories
async function fetchGitHubRepos(topic) {
  const q = topic ? `${topic} topic:ai` : 'llm agent ai stars:>500';
  const url = `https://api.github.com/search/repositories?q=${encodeURIComponent(q)}&sort=updated&order=desc&per_page=5`;

  const res = await fetchWithTimeout(url, {
    headers: {
      Accept: 'application/vnd.github+json',
      'User-Agent': 'StudyFlow-ResearchBot/1.0'
    }
  });
  if (!res.ok) return [];
  const data = await res.json();
  return (data.items || []).slice(0, 4).map(repo => ({
    source: 'GitHub',
    title: repo.full_name,
    url: repo.html_url,
    publishedAt: repo.pushed_at || repo.updated_at,
    meta: `★ ${(repo.stargazers_count || 0).toLocaleString()} • ${repo.language || 'Code'}`,
    snippet: (repo.description || 'Open-source AI repository on GitHub.').slice(0, 240)
  }));
}

// 4. Synthesize structured learning brief using Gemini + verified sources
async function synthesizeBrief({ topic, sources, keys }) {
  if (!keys.length || sources.length === 0) return null;

  const todayLabel = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });

  const sourceListText = sources
    .map((s, idx) => `[${idx + 1}] (${s.source}) "${s.title}" | URL: ${s.url} | Meta: ${s.meta} | Info: ${s.snippet}`)
    .join('\n');

  const prompt = `You are StudyFlow's AI Research & Learning Intelligence Agent. Today is ${todayLabel}.
The user requested a live brief on: "${topic || "Today's Top AI Updates & What to Learn"}".

Below are REAL, LIVE sources fetched moments ago from Hacker News, arXiv, and GitHub.
CRITICAL RULES:
- Use ONLY facts grounded in the provided sources (and optional general technical context to explain what a student should learn from them).
- NEVER invent or alter URLs. Every URL you reference must match one of the exact URLs below.
- Return valid JSON ONLY (no markdown fences, no commentary outside JSON) matching this exact schema:
{
  "headline": "Crisp 1-sentence headline summarizing today's pulse on this topic",
  "executiveSummary": ["3 to 4 concise bullet strings summarizing the biggest developments right now"],
  "whatToLearn": [
    {
      "topic": "Specific skill or concept to learn",
      "whyItMatters": "1-2 crisp sentences connecting it to today's AI developments",
      "studyTime": "e.g. 45 mins",
      "level": "Beginner | Intermediate | Advanced"
    }
  ],
  "curatedUpdates": [
    {
      "title": "Clear human-readable title",
      "source": "Hacker News | arXiv Research | GitHub",
      "summary": "2 crisp sentences explaining what happened and the key takeaway",
      "url": "Exact URL from the source list",
      "meta": "Points, stars, or paper tag"
    }
  ]
}

LIVE SOURCES:
${sourceListText}`;

  for (let i = 0; i < Math.min(2, keys.length + 1); i++) {
    const key = keys[i % keys.length];
    const model = i === 0 ? PRIMARY_MODEL : FALLBACK_MODEL;
    try {
      const res = await fetchWithTimeout(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
              temperature: 0.35,
              maxOutputTokens: 2200,
              responseMimeType: 'application/json'
            }
          })
        },
        14000
      );
      if (!res.ok) continue;
      const data = await res.json();
      const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!rawText) continue;
      const cleaned = rawText.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
      const parsed = JSON.parse(cleaned);
      if (parsed && parsed.headline) {
        return parsed;
      }
    } catch (err) {
      console.log(`[AI Pulse] Synthesis attempt ${i + 1} failed: ${err.message}`);
    }
  }
  return null;
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { topic = '' } = req.body || {};
  const cleanTopic = String(topic || '').trim();

  try {
    // Run live multi-source research concurrently
    const [hnRes, arxivRes, ghRes] = await Promise.allSettled([
      fetchHackerNews(cleanTopic),
      fetchArxiv(cleanTopic),
      fetchGitHubRepos(cleanTopic)
    ]);

    const hnItems = hnRes.status === 'fulfilled' ? hnRes.value : [];
    const arxivItems = arxivRes.status === 'fulfilled' ? arxivRes.value : [];
    const ghItems = ghRes.status === 'fulfilled' ? ghRes.value : [];

    const allSources = [...hnItems, ...arxivItems, ...ghItems];
    const keys = getConfiguredKeys();

    let synthesized = null;
    if (allSources.length > 0 && keys.length > 0) {
      synthesized = await synthesizeBrief({ topic: cleanTopic, sources: allSources, keys });
      // Verify all returned URLs come from our real fetched sources (prevents hallucinated links)
      if (synthesized && Array.isArray(synthesized.curatedUpdates)) {
        const validUrlSet = new Set(allSources.map(s => s.url));
        synthesized.curatedUpdates = synthesized.curatedUpdates
          .map((item, idx) => {
            const matched = validUrlSet.has(item.url)
              ? item.url
              : (allSources.find(s => s.title.toLowerCase() === (item.title || '').toLowerCase())?.url || allSources[idx]?.url);
            return matched ? { ...item, url: matched } : null;
          })
          .filter(Boolean);
      }
    }

    // Fallback deterministic structure if AI key missing or synthesis timed out
    if (!synthesized) {
      synthesized = {
        headline: cleanTopic
          ? `Live research snapshot for "${cleanTopic}" across ${allSources.length} real-time sources`
          : `Today's live AI updates across ${allSources.length} trending discussions, papers & repositories`,
        executiveSummary:
          allSources.length > 0
            ? allSources.slice(0, 4).map(s => `${s.source}: ${s.title}`)
            : ['Unable to reach external research feeds right now. Please try again in a moment.'],
        whatToLearn: [
          {
            topic: cleanTopic || 'AI Agent Workflows & Tool Calling',
            whyItMatters: 'Modern AI systems increasingly combine LLM reasoning with live tools, structured outputs, and retrieval.',
            studyTime: '45 mins',
            level: 'Intermediate'
          },
          {
            topic: 'Evaluation & Grounded Retrieval (RAG)',
            whyItMatters: 'Verifying citations and reducing hallucinations is essential for production AI engineering.',
            studyTime: '30 mins',
            level: 'Beginner'
          }
        ],
        curatedUpdates: allSources.slice(0, 8).map(s => ({
          title: s.title,
          source: s.source,
          summary: s.snippet || 'Click the link below to read the full source context.',
          url: s.url,
          meta: s.meta
        }))
      };
    }

    return res.status(200).json({
      success: true,
      topic: cleanTopic || "Today's AI Updates",
      researchedAt: new Date().toISOString(),
      sourcesChecked: ['Hacker News (Algolia Live API)', 'arXiv Preprint API', 'GitHub Repositories API', ...(keys.length ? ['Gemini 2.5 Flash Synthesis'] : [])],
      rawResources: allSources,
      brief: synthesized
    });
  } catch (err) {
    console.error('[AI Pulse Error]', err);
    return res.status(500).json({
      success: false,
      message: 'Failed to complete live research. Please retry.'
    });
  }
}
