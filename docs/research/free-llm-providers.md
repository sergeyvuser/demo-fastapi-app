# Free-tier LLM providers for the in-app Assistant

Researched 2026-11-29 from provider documentation. Every fact below was read on that date; free tiers change
often, so re-check before committing to one. "Not stated" means the primary page I could read did not say; it
does not mean "no". Secondary blogs were ignored except where marked.

## Summary

| Provider | Free today? | Free limits (published) | Free inputs trained on? | OpenAI-compatible | Parallel tools | Notes |
|---|---|---|---|---|---|---|
| Gemini API | Yes, Flash and Flash-Lite models | Per project; per-model numbers only inside AI Studio (not published) | **Yes** (Google pricing page) | Yes (beta) | Yes (native) | Not available in Russia; Gemini 3 needs thought signatures echoed back |
| Groq | Yes (Free plan) | Org-level; Free numbers only in console. Developer-plan base: gpt-oss-120b 30 RPM / 1K RPD / 8K TPM / 200K TPD | Not stated on pages read | Yes | Yes for Qwen/Llama; **no for gpt-oss** | Pay-as-you-go upgrade, no flat fee |
| OpenRouter `:free` | Yes | 20 RPM; 50 RPD (<$10 credits ever) or 1000 RPD (>=$10) | Depends on each model provider; separate opt-out setting for free models | Yes | Yes (`parallel_tool_calls`) | Only 10 `:free` tool-capable models listed on 2026-11-29 |
| Mistral La Plateforme | **No API free tier** | Free mode excludes API access | n/a | Not checked | n/a | API needs billing activation |
| Cerebras | **Trial only**: $5 credit, expires 30 days | gpt-oss-120b 5 RPM during trial | Not stated | Not stated | Yes | "Not intended for production use" |
| GitHub Models | **Retired** 2026-07-30 | - | - | - | - | Replaced by Azure AI Foundry / Copilot |
| Cloudflare Workers AI | Yes, 10,000 Neurons/day | 300 req/min for non-paid-plan text models | **No** (explicit) | Not confirmed | Model-dependent | Cheap paid path |
| Ollama on small VPS | Yes (own hardware) | Hardware-bound | n/a, self-hosted | `/v1` not confirmed on page read | Yes, with streaming | Quality and speed limited on CPU |

## Gemini API (Google)

- Free of charge for Gemini 3.8 Flash, 3.6 Flash, 3 Flash Preview, 2.5 Flash, 3.5 Flash-Lite, 3.1 Flash-Lite,
  2.5 Flash-Lite. Free-tier content "is used to improve Google products"; paid-tier content is not.
  Source: https://aistudio.google.com/docs/pricing (read 2026-11-29).
- Gemini 2.5 Flash and 2.5 Flash-Lite are deprecated; requests reroute to other models on 2026-12-01 (same page).
- Paid price per 1M tokens (input / output): 3.1 Flash-Lite $0.25 / $1.50; 3.5 Flash-Lite $0.30 / $2.50;
  3 Flash Preview $0.50 / $3.00; 3.8 Flash $0.75 / $3.75 until 2026-12-31, then $1.50 / $7.50 (same page).
- Limits are per project, not per API key; RPD resets at midnight Pacific; limits "aren't guaranteed". The
  docs publish no per-model free numbers; they point to the AI Studio rate-limit page, which needs a login.
  Source: https://aistudio.google.com/docs/rate-limits. **Open: the concrete free RPM/RPD must be read from an
  authenticated AI Studio session.** Third-party figures conflict and were discarded.
- Region: Russia is not on the supported list; EU, UK, US are. Source:
  https://aistudio.google.com/docs/available-regions. This restricts the account holder's location (and,
  practically, the VPS egress); confirm where the account will be created.
- OpenAI compatibility: base URL `https://generativelanguage.googleapis.com/v1beta/openai/`; function calling
  and streaming supported; the layer is still labelled beta; reasoning cannot be turned off on Gemini 3+.
  Source: https://aistudio.google.com/docs/openai.
- Native function calling supports parallel calls. For Gemini 3 models, when managing history yourself you must
  return thought and function_call steps (with signatures) unchanged or the next request fails with HTTP 400.
  Source: https://aistudio.google.com/docs/function-calling. Streaming-plus-tools was not visible in the part
  of the page read.
- IPv6 from the VPS: not verified (DNS lookups failed in the research sandbox). Google endpoints are generally
  dual-stack, but test from the VPS.

## Groq

- Rate limits apply at the organization level, not per user or key. The Developer plan base limits
  (pay-as-you-go) include: openai/gpt-oss-120b and gpt-oss-20b 30 RPM / 1K RPD / 8K TPM / 200K TPD;
  qwen/qwen3.8-27b 30 / 1K / 8K / 200K. Free-plan numbers are only in the console limits page, not in public
  docs. Source: https://console.groq.com/docs/rate-limits (read 2026-11-29).
- Free vs Developer: Free has "lower rate limits and restrictions"; upgrade needs a card/bank, is immediate,
  billing is by usage with progressive thresholds ($1, $10, $100...), nothing billed under $0.50. Source:
  https://console.groq.com/docs/billing-faqs. Per-token prices not found on the pages read.
- Tools: all hosted models support tool use. Parallel tool calls are supported by qwen3.8-27b, llama-3.3-70b-
  versatile, llama-3.1-8b-instant (and others listed); **not** by gpt-oss-20b/120b. Source:
  https://console.groq.com/docs/tool-use/overview. Streaming with tools not covered there.
- OpenAI-compatible at `https://api.groq.com/openai/v1`; 400 error for `logprobs`, `logit_bias`,
  `messages[].name`, `n` != 1. Source: https://console.groq.com/docs/openai.
- Training: Groq's privacy policy says it does not cover API data; that is governed by the Services Agreement
  and DPA, which I could not read. **Open.** Supported-countries page returned 404; regional limits unverified.

## OpenRouter `:free`

- Free model limits: 20 RPM; 50 RPD if less than $10 credits were ever bought, 1000 RPD if at least $10. A
  negative balance can break even free calls. Source: https://openrouter.ai/docs/api-reference/limits.
- On 2026-11-29 the models API filtered by `supported_parameters=tools` returned 387 models, 10 ending `:free`
  (e.g. google/gemma-4-31b-it:free, google/gemma-4-26b-a4b-it:free, several nvidia nemotron-3.x, baidu
  ernie-5.5-flash-preview, liquid lfm-3-1.7b). Source: https://openrouter.ai/api/v1/models. Free offerings
  rotate, so a hard dependency on a specific `:free` ID is fragile.
- Training: free models have a separate account setting; opting out stops routing to providers that may train.
  Terms say some models train on inputs and OpenRouter does not guarantee accuracy of each model's terms.
  Sources: https://openrouter.ai/docs/guides/privacy/logging, https://openrouter.ai/terms.
- Tool calling: `parallel_tool_calls` defaults true; per-model Tool Call Error Rate is shown; OpenAI-style
  chat completions endpoint at `/api/v1/chat/completions`. Source:
  https://openrouter.ai/docs/guides/features/tool-calling.
- Regional restrictions follow each model provider's; VPN circumvention is prohibited (Terms 5.7).
- Value as a router: one OpenAI-style API in front of many providers is a natural paid fallback.

## Mistral

- "Free mode includes a monthly usage budget for trying Vibe and Studio. It doesn't include API access.
  Creating API keys and using the API require billing activation and pay-as-you-go." Source:
  https://docs.mistral.ai/deployment/ai-studio/tier. The earlier "Experiment" API tier is not documented any
  more. Current models include Mistral Small 4 and Medium 3.5
  (https://docs.mistral.ai/getting-started/models/models_overview/); API prices were not found on the pages read.

## Cerebras

- The only free offering found is a one-time $5 promotional credit that expires 30 days after activation (API
  access pauses when it is used up); the developer tier is described as "not intended for production use".
  Source: https://www.cerebras.ai/pricing. Trial limits: gpt-oss-120b 5 RPM, 1M tokens/day; qwen-3.8-27b 300
  RPM. Source: https://inference-docs.cerebras.ai/support/rate-limits (the rate-limits URL on docs.cerebras.ai
  returned 404).
- Tools: gpt-oss-120b and qwen-3.8-27b support parallel calls, strict mode, multi-turn. Source:
  https://inference-docs.cerebras.ai/capabilities/tool-use.
- Privacy policy: inputs/outputs of inference are not retained; whether API data is used for training is not
  explicitly stated (API data may fall under the processor exclusion).
  Source: https://www.cerebras.ai/privacy-policy.
- Not a free tier for an ongoing product.

## GitHub Models

"GitHub Models has been fully retired" as of 2026-07-30; playground, catalog, inference API and BYOK are
gone. Pointers: Azure AI Foundry or GitHub Copilot. Source:
https://docs.github.com/en/github-models/use-github-models/prototyping-with-ai-models. Drop from the list.

## Cloudflare Workers AI

- 10,000 Neurons/day free, reset 00:00 UTC; beyond that $0.011 per 1,000 Neurons on Workers Paid. Source:
  https://developers.cloudflare.com/workers-ai/platform/pricing/.
- Paid token prices per 1M (input / output): gpt-oss-120b $0.35 / $0.75; gpt-oss-20b $0.20 / $0.30;
  llama-3.3-70b-instruct-fp8-fast $0.293 / $2.253; llama-3.1-8b-instruct-fp8-fast $0.045 / $0.384 (same page).
- Rate limit: 300 requests/minute for text models not requiring Workers Paid; 20 RPM per account per model for
  paid models. Source: https://developers.cloudflare.com/workers-ai/platform/limits/. (Which models fall in
  which class was not determined.)
- Data: "Cloudflare does not use Customer Content processed by Workers AI to train AI models"; no retention of
  standard inference I/O. Source: https://developers.cloudflare.com/workers-ai/platform/data-usage/.
- Tools: catalog tags multi-turn tool calling on kimi-k2.6/2.7-code, glm-4.7-flash, glm-5.3; function calling
  documented through `@cloudflare/ai-utils` and a traditional mode. Streaming with tools and an OpenAI-
  compatible `/v1/chat/completions` endpoint were not confirmed on the pages read. Source:
  https://developers.cloudflare.com/workers-ai/models/.
- A Neuron budget of 10K/day is small for a conversation with tool results; an assistant per user could exhaust
  it quickly. Needs a measurement.

## Ollama on a small VPS

- Tool calling: parallel calls and streaming with tools are supported (native `/api/chat`); the page read does
  not cover an OpenAI-compatible `/v1`. Source: https://docs.ollama.com/capabilities/tool-calling.
- No quotas or training concerns; cost is the VPS CPU/RAM, and the same host already runs the whole stack.
  I did not find a primary source for expected tokens/s on a small CPU-only VPS, so quality and latency of a
  model that fits are **unmeasured**; treat as a last-resort fallback, not a primary.

## Quality in Russian and English

No primary source gives comparable quality figures. Not claimed. Recommend a small bench: 20 prompts (short
Russian and English questions plus 5 tool-calling scenarios) run through each shortlisted provider.

## Reachability and IPv6

DNS lookups failed in the research sandbox, so IPv6 reachability of any API host was **not verified**. Test
from the VPS with `curl -6 -I` against the chosen host before deciding. Regional account restrictions found:
Gemini excludes Russia; OpenRouter inherits per-provider restrictions; Groq country list not readable.

## Ranked shortlist

1. **Gemini API free tier (Flash-Lite or Flash).** Best quality and the most complete native tool calling
   (parallel calls), OpenAI-compatible layer, cheap paid path (Flash-Lite $0.25-0.30 in). Costs: free inputs
   are used to improve Google products (alerts and prices are low-sensitivity, but disclose it); concrete free
   limits are visible only in a login; account must be created in a supported region; model lineup churns
   (2.5 models rerouted 2026-12-01).
2. **Groq (Free plan, qwen3.8-27b or llama-3.3-70b, avoiding gpt-oss for parallel calls).** Fast, OpenAI-
   compatible, org-level limits of roughly 1K RPD / 200K TPD on the base table; upgrade is simple pay-as-you-go.
   Training terms unconfirmed; regions unconfirmed.
3. **Cloudflare Workers AI.** The only candidate with an explicit "not trained on" statement and a clear
   cheap paid price; 10K Neurons/day is the constraint, and tool calling and OpenAI-compat need confirmation.

OpenRouter is not ranked as a free source (50 RPD without $10 of credits, rotating free models) but is the
best swap layer and paid fallback: buying $10 once lifts `:free` to 1000 RPD and gives access to every
provider through one API. Design the Assistant against an OpenAI-style chat/tools interface with the base URL,
key and model in config; Gemini, Groq, OpenRouter and Cerebras all take that shape.

## Open questions for the main session

- Exact Gemini free RPM/RPD for the chosen model (AI Studio login required).
- Groq Free-plan numbers and its API data/training terms (console and Services Agreement).
- IPv6 from the VPS to the chosen host, and the account holder's region.
- Whether Workers AI exposes an OpenAI-compatible endpoint and supports streamed tool calls.
