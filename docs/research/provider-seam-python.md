# Provider seam and agent loop in Python

Researched 2026-11-29 for stage-14 ticket `02-provider-seam-python`. Sources are the vendors' own docs
(read through Context7 mirrors of the upstream repos), PyPI JSON, the GitHub API, and the projects' own
security notices. Versions are as of today.

## Recommendation

Use **pydantic-ai** (`pydantic-ai-slim[openai,anthropic]`, v2.77.0) as the agent loop and provider
seam. Do not write an own port first. Keep **one thin interface of ours** on top: an
`AssistantService` that takes (conversation, user message) and yields our own stream events, so
pydantic-ai types do not leak into routers or the frontend contract.

Main trade-off accepted: the framework is young and moves fast (v2.x, weekly releases, 2198 open
issues), and its message-history format becomes our storage format. We mitigate by pinning, by
storing history through `ModelMessagesTypeAdapter` JSON plus our own `proposal` rows, and by hiding it
behind our own service so a swap to "own port + openai SDK" stays a one-module change.

## Versions and health (checked 2026-11-29)

| Library | Latest | Python | Core deps | Health |
|---|---|---|---|---|
| pydantic-ai-slim | 2.77.0 (2026-11-27) | `>=3.11`, classifiers 3.11-3.15 | pydantic, anyio, httpx2, opentelemetry-api, genai-prices, griffelib, truststore, pydantic-graph; providers are extras (`openai`, `anthropic`, `google`, ...) | pushed today, 21k stars |
| litellm | 1.111.1 (2026-11-29) | `>=3.10,<3.16`, explicit `3.14.*` dep markers | heavy: aiohttp, boto3, huggingface-hub, tokenizers, tiktoken, jinja2, jsonschema, pydantic-settings, ... | pushed today, 64k stars, 5625 open issues; two PyPI compromises (below) |
| openai | 3.60.0 (2026-11-26) | `>=3.10`, classifiers 3.10-3.14 | light: anyio, httpx2, jiter, pydantic, typing-extensions | pushed today, 114 open issues |

Sources: <https://pypi.org/pypi/pydantic-ai-slim/json>, <https://pypi.org/pypi/litellm/json>,
<https://pypi.org/pypi/openai/json>, GitHub API for `pydantic/pydantic-ai`, `BerriAI/litellm`,
`openai/openai-python`.

**Python 3.14:** all three declare support (pydantic-ai lists 3.14 and 3.15 classifiers; openai lists
3.14; litellm has explicit `3.14.*` markers for tiktoken and pydantic). Nothing found that blocks 3.14.
pydantic-ai needs pydantic `>=2.12`, compatible with our `>=3.14` project.

**LiteLLM supply-chain record (a real input to the decision):**
- 2026-03-24: PyPI releases 1.82.7 and 1.82.8 were malicious, published after the CI Trivy dependency
  was poisoned; LiteLLM removed them, rotated credentials, engaged Mandiant, and rebuilt the pipeline
  (CI/CD v2, cosign-signed GHCR images from 1.83.0-nightly).
  <https://docs.litellm.ai/blog/security-update-march-2026>
- 2026-10-21: 1.107.0 (all wheels) and the Docker tags were again malicious for about two hours; the
  recommended recovery was 1.106.2. Source is BleepingComputer
  (<https://bleepingcomputer.com/news/security/litellm-release-pipeline-hacked-to-distribute-info-stealer-malware>);
  I did not find the vendor's own post for this one, so treat details as secondary-sourced.
- Both payloads ran at interpreter start (`.pth` / `sitecustomize`) and stole cloud and AI credentials.
  A dependency that holds our LLM key and runs in the API process is a poor place for this risk.

## 1. pydantic-ai

**Models and providers.** Model is a `provider:model` string or an explicit
`OpenAIChatModel(name, provider=...)`. `OpenAICompatibleProvider(name, base_url=..., api_key=...)`
covers any OpenAI-compatible endpoint (vLLM, Ollama, gateways); native Anthropic, Google, Bedrock,
Groq etc. are extras. So "switch provider" is config (model string + key) and, for exotic cases, a
provider object, with no adapter code of ours. Sources: pydantic-ai repo `docs/models/compatible-apis.md`,
`pydantic_ai_slim/pydantic_ai/providers/openai_compatible.py`.

**Tools.** `@agent.tool` (gets `RunContext[Deps]`) and `@agent.tool_plain`; JSON schema built from type
hints and docstrings; typed dependencies (`deps_type`) carry the DB session and current User.
`ModelRetry` lets a tool ask the model to retry with fixed args.

**Deferred tools / Proposal pattern.** Doc: `docs/deferred-tools.md`
(<https://pydantic.dev/docs/ai/tools-toolsets/deferred-tools/>).
- `@agent.tool_plain(requires_approval=True)` or raising `ApprovalRequired` (conditional, with
  `ctx.tool_call_approved`) pauses the run. With `output_type=[str, DeferredToolRequests]` the run
  *ends* and returns `DeferredToolRequests(calls, approvals, metadata, validated_args)`.
- `raise CallDeferred(metadata=...)` is the variant for work done outside the loop.
- Resume is a new run: `agent.run(message_history=..., deferred_tool_results=DeferredToolResults(...))`;
  `ToolDenied(message)` hands a refusal reason to the model. Non-deferred tools in the same model
  response still execute in that turn. `conversation_id` links pause and resume; the stored
  conversation is "everything you need to resume" (serialisable with `ConversationTypeAdapter`).
- Streaming emits `DeferredToolRequestsEvent` / `DeferredToolResultsEvent`.

How it maps onto our rules (the model never writes; only the User accepts, via a separate endpoint):
1. **Preferred, simplest and safest:** the write tools the model sees are `propose_create_alert`,
   `propose_edit_alert`, `propose_pause_alert`, `propose_resume_alert`, `propose_delete_alert`. They are
   ordinary tools whose body validates args and inserts a `pending` Proposal row, returning
   "proposal #id recorded, awaiting the user's decision". The model keeps going and explains it in text.
   No write capability exists in the agent's toolset or deps (give it read-only repositories plus a
   Proposal repository). The accept endpoint is plain application code: load the row, re-validate
   against current state (the alert may have changed), execute through the normal service layer, mark
   the row. This does not use the framework's approval machinery at all, which is the point: the
   safety does not depend on the loop being configured right.
2. **Alternative:** mark the propose tools `CallDeferred` so the run stops at once and returns
   `DeferredToolRequests`; store requests as Proposals; on accept, execute outside the loop and
   optionally resume the conversation with a `DeferredToolResults` calls entry ("accepted"/"declined")
   so the model can acknowledge. Costs a second model run per decision and couples resume to framework
   internals. Use only if the model must react to the decision in the same thread; otherwise append a
   plain note to the stored history on the next user turn.

**History format.** `result.all_messages()` gives a `ModelMessage` list; it persists via
`ModelMessagesTypeAdapter` (`to_jsonable_python` / `validate_python`, or `to_json` / `validate_json`;
`all_messages_json()` exists). Docs state every field round-trips (JSON normalises tuples/datetimes).
Source: `docs/message-history.md`. Store as a JSONB column per conversation (or per message row) and
keep our own `proposal` table separate. The format is provider-neutral; provider-specific parts
(reasoning signatures) are recorded per response and filtered by provider name.

**Streaming.** `agent.run_stream_events(prompt, message_history=...)` yields `PartStartEvent`,
`PartDeltaEvent` (`TextPartDelta`, tool-call args deltas), `PartEndEvent`, `FunctionToolCallEvent`,
`FunctionToolResultEvent`, `FinalResultEvent`, ending with `AgentRunResultEvent`. Tool calls are
first-class events, so a UI can show "looking up prices..." and a "proposal created" card. Map these to
our own SSE/WebSocket event types (`text_delta`, `tool_started`, `tool_finished`, `proposal`, `done`).
Source: `docs/agent.md`.

**Stub for pytest and e2e.**
- Unit/integration: `with agent.override(model=TestModel()):` (calls every tool with generated args by
  default, then answers `success (no tool calls)`; `call_tools=[...]` and `custom_output_text` tune it),
  plus `models.ALLOW_MODEL_REQUESTS = False` as a guard so no test can reach the network.
- Scripted: `FunctionModel(function, stream_function=...)` gets `(messages, AgentInfo)` and returns a
  `ModelResponse` with `ToolCallPart`s / `TextPart`s, so a test can say "turn 1: call
  `propose_pause_alert(id=...)`, turn 2: text". `stream_function` produces deltas for streaming tests.
  Sources: `docs/api/models/test.md`, `docs/api/models/function.md`, `docs/production.md`.
- E2E gate (real process, no API key): the app builds its model from config. A config value such as
  `assistant.provider = "stub"` returns a `FunctionModel` driven by a small scripted scenario keyed on
  the last user message (deterministic, in-repo), so Playwright journeys hit the full stack (router,
  history storage, tools, Proposal rows, accept endpoint) with only the model faked. The stub lives in
  app code behind config, not in tests, because e2e runs the production image. Use
  `defer_model_check=True` so no key is needed at import.

**OTel.** Built-in `Instrumentation` capability / `Agent.instrument_all()` emits spans for agent runs,
model requests and tool calls using the OpenTelemetry GenAI semantic conventions (docs say semconv
1.37.0; data-format `version=5` default, 6 opt-in). Works with a plain `TracerProvider` and OTLP
exporter; Logfire is optional. This goes straight into our Jaeger pipeline. `include_content=False`
turns off prompt/completion capture, which we likely want for User data. Source: `docs/logfire.md`,
`docs/capabilities/instrumentation.md`. Caveat: GenAI semconv is still evolving upstream, so attribute
names may shift.

**Weight.** Slim core is modest (pydantic, anyio, httpx2, otel-api, a few small libs) plus one or two
provider extras (`openai` pulls the openai SDK, `anthropic` the anthropic SDK). No boto3/tokenizers.

**Risks.** Fast major-version cadence (v2 replaced `Agent(instrument=)` with a capability, showing API
churn); large issue backlog; the `Conversation`/capabilities API is new and docs may lag. Pin the exact
version in `uv.lock` and read release notes on each bump.

## 2. LiteLLM

- SDK: `litellm.acompletion(model="provider/model", messages, tools, stream=True)` returns OpenAI-shaped
  chunks; `stream_chunk_builder(chunks, messages=...)` rebuilds the full message from streamed tool-call
  fragments. The Proxy ("AI Gateway") is a separate server for multi-app keys and spend; its own docs say
  to use the SDK for one Python application. Sources: <https://docs.litellm.ai/docs/python_sdk>,
  `/docs/completion/stream`.
- Tools: plain OpenAI function-schema dicts; **we write the loop** (parse `tool_calls`, dispatch, append
  `role: tool`, call again). The deferred pattern is hand-rolled: do not execute, store a Proposal and
  return a tool message. History is a list of OpenAI-format dicts, trivially JSON-serialisable, but
  provider-specific extras (Gemini thought signatures) ride in `provider_specific_fields` and must be kept.
- Stub: `mock_response=` (also with `stream=True`) returns canned text without network; tool-call
  scenarios need our own fake `acompletion` or a monkeypatch. Less rich than `FunctionModel`.
- OTel: `litellm.callbacks = ["otel"]` emits spans through a callback layer, not a typed agent loop.
- Weight: heaviest of the four (boto3, huggingface-hub, tokenizers, aiohttp, jinja2, ...).
- Maintenance: very active, but two malicious PyPI releases in 2026 (above); 5625 open issues.
- Verdict: we would still write the loop, history and stub plumbing ourselves while taking the biggest
  dependency and the worst security record. Only worth it for 100+ providers or gateway features
  (budgets, virtual keys), which a single-app demo does not need.

## 3. Plain `openai` SDK + own thin port

- `AsyncOpenAI(base_url=..., api_key=...)` works against any OpenAI-compatible endpoint (Chat
  Completions streaming with `tool_calls` deltas). Light and healthy (v3.60.0, small deps). Anthropic
  native would need a second adapter (or Anthropic's OpenAI-compat endpoint, which is not
  full-featured for tools/thinking; not re-verified here).
- We write: tool schema generation, argument validation (pydantic), the loop, retry, accumulation of
  fragmented tool-call args while streaming, history format and (de)serialisation, usage accounting.
  The Proposal pattern is trivial (same as option 1 above, without framework help).
- Stub: our own `FakeLLMClient` implementing the port; fully controllable, but we build and maintain the
  scenario DSL.
- OTel: nothing built in. The OpenTelemetry project's `opentelemetry-instrumentation-openai-v2` exists
  but is beta (2.4b0) (<https://pypi.org/pypi/opentelemetry-instrumentation-openai-v2/json>); or
  hand-written spans.

## 4. Own port with per-provider adapters

Interface like `complete(messages, tools) -> AsyncIterator[Event]` with `OpenAICompatAdapter`,
`AnthropicAdapter` and `StubAdapter`. Maximum control and zero framework coupling; history is our own
pydantic models. Cost: reimplementing what pydantic-ai ships (schema generation, per-provider streaming
assembly, provider quirks in history round-tripping such as reasoning blocks, retries, OTel).
Reasonable only as the fallback if pydantic-ai proves unstable.

## Comparison

| Concern | pydantic-ai | LiteLLM SDK | openai SDK + port | Own port + adapters |
|---|---|---|---|---|
| Switch provider | config (model string / provider object) | config (model string) | base_url config; 2nd vendor = adapter | one adapter per vendor |
| Tool declare/dispatch | decorators, typed deps, schema from hints | schema dicts, own loop | schema dicts, own loop | own |
| Deferred / Proposal | built in (`CallDeferred`, `requires_approval`) or plain propose-tools | own | own | own |
| History serialisation | `ModelMessagesTypeAdapter` | OpenAI dicts | OpenAI dicts | own models |
| Streaming events | typed text/tool events | raw chunks + builder | raw chunks | own events |
| Stub | `TestModel`, `FunctionModel`, `override`, `ALLOW_MODEL_REQUESTS` | `mock_response`, partial | own fake | own fake |
| OTel GenAI | built in | callback | beta contrib / manual | manual |
| Python 3.14 | yes | yes | yes | n/a |
| Weight | small core + extras | heavy | light | light |
| Maintenance risk | fast churn | security incidents | low | ours |

## Open points for the main session

- Decide propose-tool style (plain, recommended) vs `CallDeferred` (resume-in-loop).
- Decide whether OTel runs with `include_content=False` (privacy of User chat in Jaeger) by default.
- Spike the v2 `Conversation` / `ConversationTypeAdapter` surface before fixing the storage schema;
  `ModelMessagesTypeAdapter` is the documented, lower-risk path.
- Not verified: `TestModel` streaming with tool calls, and `FunctionModel` scenario ergonomics for e2e;
  both are cheap to spike.
