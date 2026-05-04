// Supabase Edge Function — AI post summary via Anthropic Claude
// Deploy: supabase functions deploy generate-summary

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
};

async function getAvailableAnthropicModels(apiKey) {
  try {
    const res = await fetch('https://api.anthropic.com/v1/models', {
      method: 'GET',
      headers: {
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
    });
    if (!res.ok) return [];
    const payload = await res.json();
    return (payload?.data || []).map((m) => m.id).filter(Boolean);
  } catch {
    return [];
  }
}

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });

  // Quick health check to verify function deployment/connectivity.
  if (req.method === 'GET') {
    return new Response(JSON.stringify({ ok: true, function: 'generate-summary' }), {
      headers: { ...CORS, 'Content-Type': 'application/json' },
    });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    const anthropicApiKey = Deno.env.get('ANTHROPIC_API_KEY');

    if (!supabaseUrl || !serviceRoleKey) {
      throw new Error('Missing Supabase runtime env vars (SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY)');
    }
    if (!anthropicApiKey) {
      throw new Error('Missing ANTHROPIC_API_KEY secret');
    }

    const { postId, contentType = 'posts' } = await req.json();
    if (!postId) throw new Error('postId is required');

    // Map content type to table names
    const tableMap = {
      question: 'questions',
      discussion: 'discussions',
      opinion: 'opinions',
      news: 'news',
      posts: 'posts',
    };

    const tableName = tableMap[contentType] || 'posts';

    // Map content type to comment table
    const commentTableMap = {
      question: 'question_comments',
      discussion: 'discussion_comments',
      opinion: 'opinion_comments',
      news: 'news_comments',
      posts: 'comments',
    };

    const commentTableName = commentTableMap[contentType] || 'comments';

    // Map content type to ID column for comments
    const idColumnMap = {
      question: 'question_id',
      discussion: 'discussion_id',
      opinion: 'opinion_id',
      news: 'news_id',
      posts: 'post_id',
    };

    const idColumnName = idColumnMap[contentType] || 'post_id';

    const supabase = createClient(supabaseUrl, serviceRoleKey);

    // Fetch the post from the correct table
    const { data: post, error: postErr } = await supabase
      .from(tableName)
      .select('*')
      .eq('id', postId)
      .single();

    if (postErr || !post) throw new Error('Post not found');

    // Fetch comments from the correct comments table
    const { data: comments } = await supabase
      .from(commentTableName)
      .select('content, author_email')
      .eq(idColumnName, postId)
      .order('created_at', { ascending: true })
      .limit(10);

    // Fetch referenced post if any
    let refPost = null;
    if (post.referenced_post_id) {
      const { data } = await supabase
        .from(tableName)
        .select('title, content, author_email')
        .eq('id', post.referenced_post_id)
        .single();
      refPost = data;
    }

    // Build the prompt
    const lines = [
      `Post title: ${post.title}`,
    ];

    if (post.flag) lines.push(`Post type: ${post.flag}`);
    if (post.content) lines.push(`\nContent:\n${post.content.slice(0, 800)}`);
    if (refPost) {
      lines.push(`\nThis post references another post titled "${refPost.title}" by ${refPost.author_email}.`);
      if (refPost.content) lines.push(`Referenced post content: ${refPost.content.slice(0, 300)}`);
    }

    lines.push(`\nUpvotes: ${post.upvotes}`);

    if (comments && comments.length > 0) {
      lines.push(`\nTop comments (${comments.length}):`);
      comments.forEach((c) => lines.push(`- ${c.author_email}: ${c.content.slice(0, 150)}`));
    }

    lines.push(
      '\nWrite a concise 2-3 sentence summary of this community post. ' +
      'Describe what the post is about, its main argument or question, and (if relevant) the community response. ' +
      'Be neutral and informative. Do not start with "This post". ' +
      'Never say you lack access or ask for more information. If details are limited, still provide the best possible summary from the available fields.'
    );

    const prompt = lines.join('\n');

    // Discover available models for this API key and choose the best match.
    const configuredModel = Deno.env.get('ANTHROPIC_MODEL');
    const preferredModels = [
      'claude-haiku-4-5-20251001',
      'claude-sonnet-4-5-20250929',
      'claude-sonnet-4-20250514',
      'claude-3-7-sonnet-latest',
      'claude-3-5-sonnet-20241022',
      'claude-3-5-haiku-20241022',
      'claude-3-haiku-20240307',
    ];

    const availableModels = await getAvailableAnthropicModels(anthropicApiKey);

    let modelCandidates = [];

    if (configuredModel) modelCandidates.push(configuredModel);

    if (availableModels.length > 0) {
      // Prefer known fast/cost-effective models if available.
      const preferredAvailable = preferredModels.filter((m) => availableModels.includes(m));
      modelCandidates.push(...preferredAvailable);

      // Fallback to any available model if preferred ones are not present.
      if (preferredAvailable.length === 0) modelCandidates.push(...availableModels);
    } else {
      // If model list endpoint is unavailable, try known model IDs.
      modelCandidates.push(...preferredModels);
    }

    // Unique + remove empty values.
    modelCandidates = [...new Set(modelCandidates.filter(Boolean))];

    let aiData = null;
    let lastAnthropicError = null;

    for (const model of modelCandidates) {
      const anthropicRes = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': anthropicApiKey,
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({
          model,
          max_tokens: 300,
          messages: [{ role: 'user', content: prompt }],
        }),
      });

      if (anthropicRes.ok) {
        aiData = await anthropicRes.json();
        break;
      }

      const errBody = await anthropicRes.text();
      lastAnthropicError = `model=${model} -> ${errBody}`;

      // Keep trying on model-not-found; fail fast on other API errors.
      if (!errBody.includes('not_found_error')) {
        throw new Error(`Anthropic API error: ${lastAnthropicError}`);
      }
    }

    if (!aiData) {
      const availableHint = availableModels.length
        ? ` Available models for this key: ${availableModels.join(', ')}`
        : '';
      throw new Error(`Anthropic API error: ${lastAnthropicError || 'No available model worked'}.${availableHint}`);
    }

    let summary = aiData.content?.[0]?.text?.trim();
    if (!summary) throw new Error('Empty response from AI');

    // Replace low-quality limitation responses with deterministic fallback text.
    const limitationPattern = /(i\s+don'?t\s+have\s+access|i\s+cannot\s+access|need\s+the\s+full\s+post|provide\s+the\s+full\s+post|only\s+the\s+title)/i;
    if (limitationPattern.test(summary)) {
      const typeLabel = post.flag || contentType || 'post';
      const commentCount = comments?.length || 0;
      const hasContent = Boolean(post.content && String(post.content).trim().length > 0);
      const contentHint = hasContent
        ? 'The content outlines the main topic and invites community engagement.'
        : 'Details in the body are limited, so the summary focuses on the title and activity signals.';

      summary = `${post.title} is a ${typeLabel} entry with ${post.upvotes ?? 0} upvotes and ${commentCount} comment${commentCount === 1 ? '' : 's'}. ${contentHint}`;
    }

    // Cache summary in the database (update the correct table)
    await supabase.from(tableName).update({ ai_summary: summary }).eq('id', postId);

    return new Response(JSON.stringify({ summary }), {
      headers: { ...CORS, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    console.error('generate-summary error:', err);
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { ...CORS, 'Content-Type': 'application/json' },
    });
  }
});
