/*
 * AgentAltFinder — built-in migration dataset
 * Pricing, limits and API details are engineering estimates for planning.
 * Verify current vendor docs before a production cutover.
 */
window.AAF_DATA = (() => {
  const categories = [
    { id: "web", label: "Web Search & Crawl", short: "Search & Crawl" },
    { id: "email", label: "Email & Inboxes", short: "Email" },
    { id: "data", label: "Databases & Vectors", short: "Data & Vectors" },
    { id: "billing", label: "Payments & Billing", short: "Payments" },
    { id: "browser", label: "Browser & Sandboxes", short: "Browser & Sandboxes" },
    { id: "voice", label: "Voice & Comms", short: "Voice & Comms" }
  ];

  const tools = {
    tavily: { name: "Tavily", maker: "Tavily", mark: "Tv", category: "web" },
    exa: { name: "Exa", maker: "Exa Labs", mark: "Ex", category: "web" },
    firecrawl: { name: "Firecrawl", maker: "Firecrawl", mark: "Fc", category: "web" },
    brave: { name: "Brave Search", maker: "Brave", mark: "Bv", category: "web" },
    serper: { name: "Serper", maker: "Serper", mark: "Sp", category: "web" },

    resend: { name: "Resend", maker: "Resend", mark: "Rs", category: "email" },
    postmark: { name: "Postmark", maker: "ActiveCampaign", mark: "Pm", category: "email" },
    agentmail: { name: "AgentMail", maker: "AgentMail", mark: "Am", category: "email" },

    "supabase-mcp": { name: "Supabase MCP", maker: "Supabase", mark: "Sb", category: "data" },
    "postgres-mcp": { name: "Postgres MCP", maker: "MCP reference / community", mark: "Pg", category: "data" },
    chromadb: { name: "ChromaDB", maker: "Chroma", mark: "Ch", category: "data" },
    weaviate: { name: "Weaviate", maker: "Weaviate", mark: "Wv", category: "data" },
    lancedb: { name: "LanceDB", maker: "LanceDB", mark: "Ld", category: "data" },

    stripe: { name: "Stripe", maker: "Stripe", mark: "St", category: "billing" },
    lemon: { name: "Lemon Squeezy", maker: "Lemon Squeezy", mark: "Ls", category: "billing" },
    polar: { name: "Polar", maker: "Polar", mark: "Pl", category: "billing" },

    "browser-use": { name: "Browser Use", maker: "Browser Use", mark: "Bu", category: "browser" },
    playwright: { name: "Playwright", maker: "Microsoft", mark: "Pw", category: "browser" },
    browserbase: { name: "Browserbase", maker: "Browserbase", mark: "Bb", category: "browser" },
    steel: { name: "Steel", maker: "Steel", mark: "Sl", category: "browser" },
    e2b: { name: "E2B", maker: "E2B", mark: "E2", category: "browser" },
    daytona: { name: "Daytona", maker: "Daytona", mark: "Dt", category: "browser" },

    vapi: { name: "Vapi", maker: "Vapi", mark: "Vp", category: "voice" },
    retell: { name: "Retell AI", maker: "Retell AI", mark: "Rt", category: "voice" },
    twilio: { name: "Twilio", maker: "Twilio", mark: "Tw", category: "voice" },
    telnyx: { name: "Telnyx", maker: "Telnyx", mark: "Tx", category: "voice" },
    elevenlabs: { name: "ElevenLabs", maker: "ElevenLabs", mark: "El", category: "voice" },
    cartesia: { name: "Cartesia", maker: "Cartesia", mark: "Ct", category: "voice" }
  };

  const pairs = [
    /* ── Web Search & Crawl ─────────────────────────────────────────── */
    {
      id: "tavily-to-exa",
      from: "tavily",
      to: "exa",
      category: "web",
      interfaceType: "API",
      migrationEffort: "Medium",
      estimate: "45–90 min",
      pricingDiff: "Two meters instead of one: per-search fees plus content extraction when you pull text or highlights.",
      rateLimitDiff: "Search and contents calls are throttled separately; a ten-result content fan-out trips 429s sooner than the search itself.",
      keyTradeoff: "Sharper semantic recall, but content extraction is billed per result and there is no bundled answer.",
      compare: {
        pricing: {
          from: "Credit-metered. Basic and advanced searches consume one or two credits; an optional synthesized answer and raw page content ride along in the same call.",
          to: "Usage-based with two components: a fee per search plus content extraction charges when you request text, highlights, or summaries for results."
        },
        support: {
          from: "REST API and official SDKs. No first-party MCP server or CLI; most agent frameworks ship a native Tavily wrapper.",
          to: "REST API, official SDKs, and a hosted MCP server. Generic HTTP tool wrappers work with the x-api-key header."
        },
        payload: {
          from: "Returns results[] with title, url, a query-matched content snippet, and optional raw_content. include_answer adds a ready-to-use synthesis.",
          to: "Returns semantic results[] with text, sentence-level highlights[], and optional summaries. Highlights are compact evidence; full page text can be large unless capped."
        },
        rateLimit: {
          from: "Monthly credit allowance plus per-minute request ceilings. A single 429 backoff is usually enough for normal agent fan-out.",
          to: "Separate RPS ceilings for search and contents endpoints. Parallel content fetches burn the contents limit quickly, so cap fan-out and reuse results."
        },
        bestFit: {
          from: "Agents that need fast, grounded snippets and an optional one-shot answer with predictable credit budgeting.",
          to: "Research and RAG agents where conceptual similarity matters more than keyword overlap, and relevant sentences beat whole-page chunks."
        }
      },
      whySwitch: [
        "Embedding-based retrieval finds conceptually related pages even when the user query shares few exact keywords with the source.",
        "Highlights return the supporting sentences, so the model gets compact evidence instead of a 2,000-token page.",
        "Domain and date filters map directly to research tasks such as “recent filings from these five domains”."
      ],
      whereWorse: [
        "There is no bundled answer endpoint like Tavily’s include_answer; you synthesize from highlights or add a separate LLM call.",
        "Spend is harder to forecast because text extraction is billed per result, and text: true on ten results adds up quickly.",
        "Freshness follows Exa’s crawl cadence, so fast-moving sources may lag where Tavily’s live crawl returned a fresher snippet."
      ],
      breakingChanges: [
        "Auth moves from Authorization: Bearer tvly-… (or the legacy body api_key) to the x-api-key header.",
        "Results move from results[].content to results[].text and highlights[]. Any parser that reads .content gets undefined.",
        "max_results becomes numResults, and search_depth has no direct equivalent; map depth to Exa’s search type and content options instead.",
        "Exa does not return a synthesized answer by default. Code that reads Tavily’s answer field must be removed or rewritten."
      ],
      envVars: [
        { from: "TAVILY_API_KEY", to: "EXA_API_KEY", note: "New key and new header. Keep the old variable only while the rollback flag exists." }
      ],
      steps: [
        {
          title: "Snapshot the fields your agent actually reads",
          detail: "Record every property consumed from Tavily’s response (for example results[].title, .url, .content, and optional .answer). That normalized shape becomes the contract your adapter must preserve."
        },
        {
          title: "Put an Exa adapter behind the existing tool name",
          detail: "Keep the tool name and JSON schema the model already knows. Inside execute, call Exa with x-api-key, query, numResults, and contents: { text: { maxCharacters: 1200 }, highlights: true }, then map each result to the old shape."
        },
        {
          title: "Replace the bundled answer deliberately",
          detail: "If the agent relied on Tavily’s answer, either append an explicit synthesis step over Exa highlights or rewrite the tool description so the model knows it receives evidence only."
        },
        {
          title: "Bound content spend and concurrency",
          detail: "Cap maxCharacters, prefer highlights before full text, and limit parallel content requests per agent run so token costs and contents-endpoint 429s stay predictable."
        },
        {
          title: "Shadow-run both providers on production-like queries",
          detail: "Send a sampled query set to Tavily and Exa in parallel. Log latency, top-three URL overlap, empty-result rate, highlight coverage, and cost per run; promote only if your eval set passes."
        },
        {
          title: "Flip the rollout flag and retire the old key",
          detail: "Move traffic from 0% to 100%, watch 429 and empty-result rates for one full traffic cycle, then delete TAVILY_API_KEY from the runtime and update .env.example."
        }
      ],
      rollback: "Flip the adapter flag back to Tavily while both keys remain active. Replay failed turns with Tavily; do not mix providers inside a single tool-call retry loop."
    },
    {
      id: "tavily-to-firecrawl",
      from: "tavily",
      to: "firecrawl",
      category: "web",
      interfaceType: "API",
      migrationEffort: "Medium",
      estimate: "1–2 hours",
      pricingDiff: "One credit pool for search plus scrape, but markdown extraction on ten results burns far more credits than a snippet-only search.",
      rateLimitDiff: "Search and scrape share concurrency and credit ceilings; large crawls can starve latency-sensitive agent searches.",
      keyTradeoff: "You gain full-page markdown and a real crawl queue, but pay per page and take on response-shape normalization.",
      compare: {
        pricing: {
          from: "Credit-metered searches. Snippets and an optional answer are included; raw content costs extra credits only when requested.",
          to: "Credit-metered across search, scrape, and crawl. Search can return full-page markdown inline, and multi-page crawls charge per page until your plan ceiling is hit."
        },
        support: {
          from: "REST API and SDKs. No first-party MCP server or CLI; framework integrations are widespread.",
          to: "REST API, official SDKs, an MCP server, and the open-source self-host path. The same client exposes search, scrape, crawl, and extraction jobs."
        },
        payload: {
          from: "Ranked results[] with title, url, content snippet, optional raw_content, and an optional answer.",
          to: "Search responses nest results under data.web[] on the v2 endpoint. Each item can include description, markdown, html, links, and metadata; the markdown is clean but often thousands of tokens."
        },
        rateLimit: {
          from: "Monthly credit cap and per-minute request limits; typical agent searches rarely hit concurrency walls.",
          to: "Concurrency and credit ceilings span all crawl jobs. A long crawl can consume both, so isolate agent search traffic from bulk ingestion jobs."
        },
        bestFit: {
          from: "Low-latency Q&A and snippet retrieval where a short, query-matched excerpt is enough.",
          to: "Deep research agents and RAG ingestion that need full-page markdown, site-wide crawls, or structured extraction from known URLs."
        }
      },
      whySwitch: [
        "One tool covers search, page scraping, site crawling, and schema-based extraction instead of stitching three vendors together.",
        "Full-page markdown is cleaner input for deep research than a 500-character snippet, with less risk of missing a key table or caveat.",
        "Scrape and crawl jobs return job IDs, so long-running site ingestion no longer blocks an agent’s search turn."
      ],
      whereWorse: [
        "Returning markdown for ten results can be several times the token cost of snippet search and may require chunking before it fits an agent context.",
        "The v2 search payload nests results under data.web, while scraped pages have their own shape, so a single uniform result parser no longer works.",
        "Bulk crawls consume the same credit pool and concurrency budget as interactive search; noisy neighbors need separate API keys or queues."
      ],
      breakingChanges: [
        "Endpoint and auth change: POST /v2/search with Authorization: Bearer fc-… replaces the Tavily search call.",
        "Results move from a top-level results[] array to data.web[] on v2 search, with description instead of content and optional markdown.",
        "max_results becomes limit. include_answer, search_depth, and topic have no one-to-one equivalents and must be removed or re-prompted.",
        "Content fields are optional per request; if the model expects page text, you must explicitly enable markdown or scrape the URLs in a second call."
      ],
      envVars: [
        { from: "TAVILY_API_KEY", to: "FIRECRAWL_API_KEY", note: "Bearer token for Firecrawl. Remove the tvly- key once rollout completes." }
      ],
      steps: [
        {
          title: "Separate search from page reading in your design",
          detail: "List which agent behaviors need a short answer, which need page content, and which need a multi-page crawl. Firecrawl bills and shapes these differently, so collapse them into one tool only if the contract allows."
        },
        {
          title: "Build a response normalizer for data.web",
          detail: "Wrap Firecrawl search in an adapter that inspects data.web, maps description to your snippet field, and truncates markdown to a fixed character budget before it reaches the model."
        },
        {
          title: "Replace include_answer with explicit synthesis",
          detail: "Firecrawl search does not produce Tavily-style answers. Add a synthesis step over titles and descriptions, or adjust the system prompt to ask the model to cite raw results."
        },
        {
          title: "Isolate interactive search from crawl traffic",
          detail: "Give long crawl or extract jobs a separate API key and queue. Set concurrency limits below your plan ceiling so background crawls cannot cause 429s on live agent turns."
        },
        {
          title: "Shadow-test result coverage and token size",
          detail: "Replay real queries against both providers. Compare top-five URL overlap, snippet quality, average payload tokens, and p95 latency with markdown enabled versus disabled."
        },
        {
          title: "Cut over and remove Tavily fields from prompts",
          detail: "Flip the adapter, monitor credit burn per turn for 48 hours, then remove TAVILY_API_KEY and any prompt language that references Tavily-specific answer or topic fields."
        }
      ],
      rollback: "Route the adapter back to Tavily search. Because Firecrawl crawl jobs are asynchronous, cancel or ignore in-flight jobs and replay only the final answers users saw."
    },
    {
      id: "exa-to-brave",
      from: "exa",
      to: "brave",
      category: "web",
      interfaceType: "API",
      migrationEffort: "Medium",
      estimate: "45–75 min",
      pricingDiff: "Per-search plus content-extraction fees become a flat per-query plan; snippets are included and page text is no longer on the bill.",
      rateLimitDiff: "Entry plans commonly cap throughput near one query per second, so parallel search fan-out needs a queue.",
      keyTradeoff: "Independent web index and predictable per-query cost, but no semantic retrieval and no page text.",
      compare: {
        pricing: {
          from: "A search fee plus content extraction charges whenever you request text, highlights, or summaries for results.",
          to: "Plan-based query volumes with a monthly free tier. Each query returns snippets and multiple verticals, with no per-result content-extraction line."
        },
        support: {
          from: "REST API, official SDKs, and a hosted MCP server. No CLI.",
          to: "REST API only, called with GET and query parameters. No official MCP server or CLI, so you wrap it as a custom tool."
        },
        payload: {
          from: "results[] with title, url, text, highlights, and summaries. Ranking is embedding-based.",
          to: "web.results[] with title, url, description, age, and extra_snippets[]. Ranking comes from Brave’s independent index; results are keyword-driven and carry snippets only."
        },
        rateLimit: {
          from: "Separate RPS ceilings for search and contents calls, so wide content fan-out is the usual bottleneck.",
          to: "Plan-level QPS enforced on every query. Entry tiers are tight, so smooth bursts with a queue and respect rate-limit headers before retrying."
        },
        bestFit: {
          from: "Semantic research and RAG discovery where conceptual similarity beats keyword matching.",
          to: "Fresh web and news lookups where short ranked snippets and predictable per-query cost matter more than semantic recall."
        }
      },
      whySwitch: [
        "Brave runs its own crawl and index, so results do not inherit Google or Bing ranking changes.",
        "One query price includes snippets and extra_snippets, which removes the second content-extraction invoice and its budget surprises.",
        "extra_snippets returns several query-relevant passages from a page, giving comparison answers more evidence per result."
      ],
      whereWorse: [
        "There is no embedding-based search. Paraphrased or conceptual queries fall back to keyword matching and may miss relevant sources.",
        "No full page text or markdown is returned. If the agent must read inside a page, add a scraper and accept the extra latency and vendor.",
        "Entry-tier QPS is low; an agent that used to fan out five Exa searches in parallel must now queue them or upgrade tiers."
      ],
      breakingChanges: [
        "Auth and transport change: x-api-key with a POST JSON body becomes X-Subscription-Token with a GET request to /res/v1/web/search.",
        "numResults maps to count, and includeDomains has no direct parameter; add site: operators to q or filter results after the call.",
        "The response moves from results[] to web.results[]. text and highlights[] disappear; map to description and extra_snippets[] instead.",
        "There is no contents endpoint or summary field. Any code path that fetched full text by result ID must be removed or backed by a separate scraper."
      ],
      envVars: [
        { from: "EXA_API_KEY", to: "BRAVE_API_KEY", note: "Sent as the X-Subscription-Token header. Never send it as a URL parameter." }
      ],
      steps: [
        {
          title: "Rewrite the request builder for GET and query parameters",
          detail: "Replace the JSON POST body with query parameters: q, count, country, search_lang, and freshness. Move domain filters into site: clauses inside q and delete Exa-only options such as type and contents."
        },
        {
          title: "Swap the auth header and update the tool schema",
          detail: "Send X-Subscription-Token: BRAVE_API_KEY plus Accept: application/json. Keep the model-facing tool schema unchanged so the agent does not need new prompting."
        },
        {
          title: "Normalize web.results[] back to the old evidence shape",
          detail: "Map description to the snippet field and join extra_snippets[] into a bounded evidence string. Since there is no full text, cap the combined snippet at roughly 1,200 characters per result."
        },
        {
          title: "Add a queue for search fan-out",
          detail: "If the agent issues multiple searches per turn, route them through a concurrency-1 or concurrency-2 queue with exponential backoff. Treat 429 and 5xx responses as retryable; do not retry 401 or 422."
        },
        {
          title: "Compare evidence quality on keyword and concept queries",
          detail: "Build a replay set with both keyword-heavy and conceptual queries. Measure top-three URL overlap, whether the answer exists in the returned snippets, and how often a second fetch step becomes necessary."
        },
        {
          title: "Cut over and remove content-fetch code paths",
          detail: "Flip the adapter, monitor 429 counts and answer-without-fetch rate, then delete EXA_API_KEY and the dead content-extraction code so the next maintainer does not assume it still works."
        }
      ],
      rollback: "Restore the Exa adapter by flipping the provider flag. Because the normalized output shape was kept stable, rollback does not require a prompt or agent redeploy."
    },
    {
      id: "firecrawl-to-serper",
      from: "firecrawl",
      to: "serper",
      category: "web",
      interfaceType: "API",
      migrationEffort: "Medium",
      estimate: "1–2 hours",
      pricingDiff: "One credit pool for search and markdown becomes prepaid per-query credits; page extraction is no longer included.",
      rateLimitDiff: "Crawl concurrency ceilings disappear, but per-key QPS limits remain and must absorb bursty multi-query agent turns.",
      keyTradeoff: "Cheaper, Google-shaped SERP results, but you lose markdown, crawl jobs, and a single bill.",
      compare: {
        pricing: {
          from: "Credit-metered across search, scrape, and crawl. Returning markdown inline consumes credits per page and crawls scale with page count.",
          to: "Prepaid credit packs spent per query. A standard web search typically costs one credit and includes SERP features; page content extraction is not offered."
        },
        support: {
          from: "REST API, SDKs, an MCP server, and an open-source self-host option. Search, scrape, crawl, and extract share one client.",
          to: "REST API and SDKs with community MCP wrappers. No first-party MCP server or CLI, and no crawling or scraping endpoints."
        },
        payload: {
          from: "Search results under data.web[] include title, url, description, and optional markdown, html, links, and metadata. Crawl jobs return complete page sets.",
          to: "organic[] carries title, link, snippet, position, date, and sitelinks. Optional blocks include answerBox, peopleAlsoAsk, relatedSearches, topStories, and places; no page markdown."
        },
        rateLimit: {
          from: "Concurrency and credit ceilings are shared across interactive search and long-running crawl jobs.",
          to: "Per-key QPS limits apply to every endpoint, and credit packs cap total monthly volume. High-volume agents need a client-side queue rather than unbounded fan-out."
        },
        bestFit: {
          from: "Deep reading, structured extraction, and multi-page ingestion where the agent needs page content.",
          to: "Fast SERP discovery, answer boxes, local/places lookups, shopping, and news search where snippets are enough."
        }
      },
      whySwitch: [
        "Serper returns Google SERP features such as answerBox, peopleAlsoAsk, and relatedSearches that are useful signals for research agents.",
        "A standard search is one lightweight request, so latency and cost no longer scale with how many pages a crawl would have fetched.",
        "Scraping and crawling leave the critical path: fewer moving parts, no async job polling, and a simpler tool contract."
      ],
      whereWorse: [
        "No markdown, scraping, or crawling. Any step that reads page content needs Firecrawl or another scraper, which splits the bill and adds a second failure point.",
        "SERP snippets truncate detail. Agents answering questions about tables, changelogs, or terms may miss facts that sit deeper on the page.",
        "You trade an independent crawler for a third-party layer over Google results, inheriting Google ranking shifts and Serper’s upstream dependencies."
      ],
      breakingChanges: [
        "Endpoint and auth change: POST https://google.serper.dev/search with X-API-KEY replaces the Firecrawl /v2/search call with Authorization: Bearer.",
        "Result path moves from data.web[] to organic[], url becomes link, description becomes snippet, and position is now explicit.",
        "limit maps to num, and location/gl/hl/tbs become top-level parameters. Firecrawl-only crawl, scrape, and extract methods have no counterpart.",
        "The markdown field disappears. Remove prompt instructions that rely on full-page markdown or add a separate fetch step."
      ],
      envVars: [
        { from: "FIRECRAWL_API_KEY", to: "SERPER_API_KEY", note: "Sent as X-API-KEY. If you keep Firecrawl for page reads, keep both keys." }
      ],
      steps: [
        {
          title: "Audit which agent tools depend on page content",
          detail: "Tag every call site as discovery-only or content-dependent. Discovery calls can move to Serper directly; content-dependent calls need a separate scraper or must be cut from scope."
        },
        {
          title: "Replace the search adapter with a Serper client",
          detail: "POST JSON to https://google.serper.dev/search with X-API-KEY, q, num, gl, hl, and optional tbs. Convert limit to num and keep the model-facing tool name unchanged."
        },
        {
          title: "Flatten organic[] and optional answer blocks",
          detail: "Map link to url, snippet to snippet, and title to title. When answerBox or peopleAlsoAsk exists, pass it as a separate optional evidence field instead of concatenating it into every snippet."
        },
        {
          title: "Add a per-key request queue",
          detail: "Wrap Serper calls in a token-bucket queue set below your plan’s QPS ceiling. Retry 429s, 500s, and 502s with jittered backoff; fail fast on 400 and 403 so bad queries do not loop."
        },
        {
          title: "Replay research prompts and measure snippet adequacy",
          detail: "Run twenty real research prompts and score whether the agent can answer correctly from snippets alone. If more than a small share fail, keep Firecrawl as a read_page tool rather than forcing Serper to do both jobs."
        },
        {
          title: "Cut over and remove crawl orchestration from the agent",
          detail: "Flip the adapter and disable crawl-polling steps in the agent loop. After a stable traffic window, remove FIRECRAWL_API_KEY if page reads moved to another vendor, or scope it to the remaining read tool."
        }
      ],
      rollback: "Flip the adapter back to Firecrawl search. If Serper exposed answerBox content in prompts, make that field optional before rollback so the old adapter can omit it safely."
    },
    {
      id: "brave-to-serper",
      from: "brave",
      to: "serper",
      category: "web",
      interfaceType: "API",
      migrationEffort: "Low",
      estimate: "20–45 min",
      pricingDiff: "Plan-based query volume becomes prepaid per-query credits; both include snippets, and Serper adds Google answer blocks for the same query.",
      rateLimitDiff: "Brave caps QPS by plan tier; Serper applies per-key QPS too, so both need a queue when an agent fans out several searches per turn.",
      keyTradeoff: "Google-grade SERP features at a similar per-query cost, but you lose an independent index and inherit Google-shaped volatility.",
      compare: {
        pricing: {
          from: "Monthly query plans with a free tier. Each query returns snippets and can target web, news, image, or video results.",
          to: "Prepaid query credits with a trial allowance. Standard searches spend about one credit, and answerBox, peopleAlsoAsk, and relatedSearches are included when present."
        },
        support: {
          from: "REST API only. No official MCP server or CLI; tools wrap the GET endpoint manually.",
          to: "REST API and SDKs with community MCP wrappers. No first-party MCP server or CLI."
        },
        payload: {
          from: "web.results[] with title, url, description, extra_snippets[], age, and profile. Separate news and video blocks may appear in the same response.",
          to: "organic[] with title, link, snippet, date, position, and sitelinks. Optional answerBox, peopleAlsoAsk, relatedSearches, topStories, and places blocks appear when Google surfaces them."
        },
        rateLimit: {
          from: "QPS is tied to the plan tier and reported through rate-limit headers. Entry tiers are tight.",
          to: "A per-key QPS ceiling applies across endpoints, with credit-pack volume capping total usage. Queue bursts and back off on 429 responses."
        },
        bestFit: {
          from: "Independent-index searches, freshness checks, and privacy-sensitive lookups that rely on concise snippets.",
          to: "Google-shaped outbound research, local, shopping, and news agents that benefit from SERP features and long-tail coverage."
        }
      },
      whySwitch: [
        "Serper surfaces Google answerBox, peopleAlsoAsk, and sitelinks, which often answer a sub-question without an extra search or page fetch.",
        "One adapter covers web, news, places, shopping, and images, so several thin search tools can collapse into a single parameterized tool.",
        "Long-tail and local queries tend to be more complete on Google’s index, which reduces empty-result retries for niche agent tasks."
      ],
      whereWorse: [
        "You give up index independence. Results are Google-shaped through a third party, so ranking changes and upstream access sit outside your control.",
        "Optional SERP blocks are inconsistent: answerBox is absent for many queries, so prompts and parsers must treat every block as present-or-missing.",
        "extra_snippets has no direct equivalent; you get one snippet per organic result, which may be thinner evidence for comparison questions."
      ],
      breakingChanges: [
        "Auth header changes from X-Subscription-Token to X-API-KEY, and the request changes from GET /res/v1/web/search to POST https://google.serper.dev/search with a JSON body.",
        "Parameter names change: count becomes num, country becomes gl, and search_lang becomes hl. Freshness maps to tbs (for example qdr:d, qdr:w, qdr:m).",
        "Response moves from web.results[] to organic[], with url renamed to link and description renamed to snippet. extra_snippets[] is gone.",
        "News and video blocks are no longer top-level siblings; news uses the /news endpoint, while some verticals arrive as optional SERP blocks."
      ],
      envVars: [
        { from: "BRAVE_API_KEY", to: "SERPER_API_KEY", note: "Header and transport both change; do not reuse the Brave key name as an alias." }
      ],
      steps: [
        {
          title: "Rebuild the request as a JSON POST",
          detail: "Translate q, count→num, country→gl, search_lang→hl, and freshness→tbs. Send X-API-KEY and Content-Type: application/json to https://google.serper.dev/search."
        },
        {
          title: "Map web.results[] to organic[]",
          detail: "Update field reads from url to link, description to snippet, and drop extra_snippets. Keep an internal normalized result object so future swaps touch only this mapper."
        },
        {
          title: "Add optional SERP feature handling",
          detail: "If answerBox or peopleAlsoAsk exist, append them to the evidence string with clear labels; otherwise omit them. Never require these fields in the output schema."
        },
        {
          title: "Queue and cap fan-out",
          detail: "Set a concurrency limit below your Serper QPS ceiling with retry and jitter on 429. For news queries, split into a /news call only when the tool schema explicitly asks for news."
        },
        {
          title: "Run a side-by-side eval on twenty queries",
          detail: "Compare Brave and Serper on top-five URL overlap, answer-bearing snippets, empty-result rate, and latency. Flip traffic only if answer quality holds and 429s stay near zero."
        },
        {
          title: "Cut over and clean up env and prompts",
          detail: "Flip the adapter, remove BRAVE_API_KEY from runtime secrets, and delete any prompt example that references Brave-specific fields such as extra snippets."
        }
      ],
      rollback: "Switch the provider flag back to Brave. Because the normalized result object is unchanged, rollback needs no prompt edits; just drain the Serper queue first."
    },
    /* ── Email & Inboxes ────────────────────────────────────────────── */
    {
      id: "resend-to-postmark",
      from: "resend",
      to: "postmark",
      category: "email",
      interfaceType: "API",
      migrationEffort: "Low",
      estimate: "30–60 min",
      pricingDiff: "Both bill by email volume, but Postmark splits transactional and broadcast credits into separate buckets.",
      rateLimitDiff: "Per-account Resend limits become per-server and per-stream Postmark throttles, isolating bulk campaigns from transactional bursts.",
      keyTradeoff: "Deeper deliverability tooling and stream isolation, at the cost of PascalCase payloads, a required stream, and no idempotency header.",
      compare: {
        pricing: {
          from: "Monthly plan with an included email quota; overage, dedicated IPs, and higher tiers are line items on one volume meter.",
          to: "Monthly volume tiers split across transactional and broadcast streams. Each stream draws from its own allowance, so one quota becomes two budgets."
        },
        support: {
          from: "REST API, SMTP, SDKs, and webhooks. No first-party MCP server or CLI; framework wrappers are common.",
          to: "REST API, SMTP, SDKs, and per-stream webhooks. No first-party MCP server or CLI, and no stream-specific SDKs."
        },
        payload: {
          from: "Lowercase JSON: from, to, subject, html, text, reply_to, headers, tags. Responses return an id string.",
          to: "PascalCase JSON: From, To, Subject, HtmlBody, TextBody, ReplyTo, MessageStream. Responses return MessageID, SubmittedAt, and ErrorCode."
        },
        rateLimit: {
          from: "Per-account request limits shared by every sender. Retryable 429s become more likely during campaign spikes.",
          to: "Throttles apply per server and message stream. Broadcast traffic no longer competes with password resets, provided you split servers or streams correctly."
        },
        bestFit: {
          from: "Developer-first products that send product and transactional email from one TypeScript codebase.",
          to: "Transactional-heavy products that also send campaigns and want stream isolation, ISP diagnostics, and mature deliverability controls."
        }
      },
      whySwitch: [
        "Postmark separates transactional and broadcast streams, so a large campaign cannot crowd out password resets or receipts.",
        "Deliverability tooling is deeper out of the box, including bounce classification, ISP-level analytics, and domain reputation guidance.",
        "The same server token works for REST and SMTP, which simplifies migrating older senders that still speak SMTP."
      ],
      whereWorse: [
        "PascalCase keys, a mandatory MessageStream, and a different error envelope add friction compared with Resend’s lowercase JSON.",
        "Broadcast and transactional allowances are priced separately, so a single monthly quota turns into two budgets to monitor.",
        "There is no documented equivalent to Resend’s Idempotency-Key header, so duplicate-send protection moves into your application layer."
      ],
      breakingChanges: [
        "Auth moves from Authorization: Bearer re_… to X-Postmark-Server-Token plus Accept: application/json at https://api.postmarkapp.com/email.",
        "Payload keys become PascalCase and change names: from/to/subject/html/text/reply_to become From/To/Subject/HtmlBody/TextBody/ReplyTo, and MessageStream is required.",
        "Response { id } becomes { MessageID, ErrorCode, Message }. Error responses use ErrorCode and Message instead of Resend’s statusCode, name, message shape.",
        "Resend’s Idempotency-Key header has no direct replacement. Persist a business dedupe key and check it before calling Postmark.",
        "Webhook verification changes from Svix headers to Postmark’s webhook configuration and event payloads; email.delivered maps to Delivery, and email.bounced maps to Bounce."
      ],
      envVars: [
        { from: "RESEND_API_KEY", to: "POSTMARK_SERVER_TOKEN", note: "Use a server token, not the account token. One token per Postmark server." },
        { from: "—", to: "POSTMARK_MESSAGE_STREAM", note: "Required in every send. Use outbound for transactional mail and a separate stream for broadcasts." }
      ],
      steps: [
        {
          title: "Inventory every send path and webhook consumer",
          detail: "List transactional sends, batch or campaign sends, and all webhook handlers. Decide which Postmark message stream each path uses; mixing campaigns into outbound defeats isolation."
        },
        {
          title: "Verify your sending domain in Postmark alongside Resend",
          detail: "Add Postmark’s DKIM and return-path records without deleting Resend’s records. Use a subdomain if your DNS provider makes side-by-side verification awkward."
        },
        {
          title: "Replace the send adapter and error mapping",
          detail: "Send PascalCase fields with the server token header, add MessageStream, and map MessageID back to your internal { id } contract. Translate ErrorCode values into the same retryable versus terminal categories your queue already uses."
        },
        {
          title: "Recreate idempotency above the provider",
          detail: "Store a dedupe record keyed by business event (for example invoice_id + recipient) before sending, and mark it sent only after a 2xx. Do not rely on an Idempotency-Key header surviving the swap."
        },
        {
          title: "Swap webhook verification and event names",
          detail: "Configure Postmark webhooks per stream, verify their credentials or headers, and map Delivery, Bounce, SpamComplaint, and Open events into your existing internal event schema before enabling them."
        },
        {
          title: "Canary on a low-risk stream, then cut over",
          detail: "Route password resets or a small transactional slice to Postmark first. Compare inbox placement and latency for 24 hours, then move all streams and remove RESEND_API_KEY."
        }
      ],
      rollback: "Flip the provider flag back to Resend. Re-enable Resend webhooks and replay any unsent dedupe records only after checking Postmark’s delivery log to avoid double sends."
    },
    {
      id: "resend-to-agentmail",
      from: "resend",
      to: "agentmail",
      category: "email",
      interfaceType: "API",
      migrationEffort: "Medium",
      estimate: "1–2 hours",
      pricingDiff: "Per-sent-email billing becomes inbox allowance plus inbound and outbound message volume, so idle inboxes and stored threads now count.",
      rateLimitDiff: "Outbound request throttling is replaced by per-inbox and per-organization limits across reads, sends, and webhook deliveries.",
      keyTradeoff: "Agents get real inboxes and threads instead of a send-only pipe, but you take on an inbox data model and inbound webhook pipeline.",
      compare: {
        pricing: {
          from: "Monthly plans priced by outbound email volume. There is no inbox resource to budget or clean up.",
          to: "Plans combine an inbox allowance, message volume across inbound and outbound mail, and retention. Every agent inbox is a billable, long-lived resource."
        },
        support: {
          from: "REST API, SMTP, SDKs, and webhooks. No first-party MCP server or CLI.",
          to: "REST API and SDKs built around inboxes, messages, threads, labels, and webhooks. The product is API-first for agents, not an SMTP relay with a CLI."
        },
        payload: {
          from: "One stateless call takes from, to, subject, html, and text, returning { id }. Inbound mail is not part of the core send contract.",
          to: "Sending is scoped to an inbox: the inbox identifies the sender and response objects carry message and thread IDs. Inbound mail arrives as structured webhook events and can be read back as threads."
        },
        rateLimit: {
          from: "Per-account outbound request limits. Retrying 429s is enough for most products.",
          to: "Limits apply across inbox creation, reads, sends, and updates. Polling every inbox on a timer wastes quota; subscribe to webhooks and cache thread state locally."
        },
        bestFit: {
          from: "Products that mainly need to fire transactional or product emails from a shared domain.",
          to: "Agent products where each agent needs its own address, persistent thread history, and machine-readable handling of replies."
        }
      },
      whySwitch: [
        "Each agent can own a dedicated inbox address and thread history, so replies arrive where the agent already keeps context.",
        "Inbound messages are delivered as structured JSON objects, removing most MIME parsing and mailbox polling code.",
        "Threads and labels become native primitives for multi-turn email workflows instead of tables you maintain yourself."
      ],
      whereWorse: [
        "Sending stops being one stateless call. You now manage inbox IDs, thread IDs, and webhook subscriptions as part of the agent loop.",
        "Inbox hosting does not solve cold-outreach deliverability; domain reputation and content are still your responsibility.",
        "New failure modes appear: at-least-once webhook delivery, duplicate inbound events, and storage or retention caps on large threads."
      ],
      breakingChanges: [
        "Sending becomes inbox-scoped: the request needs an inbox identifier and message fields, and the sender address is bound to that inbox instead of an arbitrary from value.",
        "The send response { id } expands to message and thread identifiers. Add thread_id to your database schema before cutover.",
        "Inbound processing requires a webhook endpoint with AgentMail signature verification and idempotent handling keyed by message ID.",
        "Delivery and bounce event payloads differ from Resend’s email.delivered and email.bounced events; analytics mapping must be rewritten.",
        "AgentMail does not read RESEND_API_KEY or Resend’s Idempotency-Key header. Provision a new key and keep dedupe logic in your application."
      ],
      envVars: [
        { from: "RESEND_API_KEY", to: "AGENTMAIL_API_KEY", note: "New bearer token for inbox, message, and thread operations." },
        { from: "RESEND_FROM_EMAIL", to: "AGENTMAIL_INBOX_ID", note: "The inbox address replaces the shared from address. Store one inbox ID per agent." }
      ],
      steps: [
        {
          title: "Split your flows into outbound-only and conversational",
          detail: "Tag each email flow. Receipts and alerts can move as simple outbound sends; anything expecting a reply needs an inbox, a webhook consumer, and thread storage."
        },
        {
          title: "Provision inboxes and verify the sending domain",
          detail: "Create one inbox per agent or per shared workflow, attach your verified domain, and record each inbox ID in configuration. Keep Resend’s DNS records in place until cutover is complete."
        },
        {
          title: "Rewrite the send adapter around inboxes",
          detail: "Replace the shared from field with the inbox context, capture both message and thread IDs from the response, and keep a normalized internal send result so callers do not depend on AgentMail’s raw shape."
        },
        {
          title: "Build and secure the inbound webhook endpoint",
          detail: "Verify AgentMail’s webhook signature, acknowledge with a 2xx before slow processing, and deduplicate by provider message ID. Append messages to the local thread store in arrival order."
        },
        {
          title: "Cap retention and polling costs",
          detail: "Stop any inbox polling loops. Define how long threads and attachments stay in AgentMail, archive older threads locally if retention is limited, and alert on inbox or message quota thresholds."
        },
        {
          title: "Canary one agent inbox, then expand",
          detail: "Run one low-risk agent on an AgentMail inbox with replies flowing into a staging webhook. Verify reply threading, duplicate handling, and bounce events before moving transactional sends."
        }
      ],
      rollback: "Keep Resend configured as the outbound fallback for one release. If AgentMail fails, route sends back through Resend and pause inbox webhooks; inbound messages received during the window must stay readable in AgentMail for later replay."
    },
    {
      id: "postmark-to-resend",
      from: "postmark",
      to: "resend",
      category: "email",
      interfaceType: "API",
      migrationEffort: "Low",
      estimate: "30–60 min",
      pricingDiff: "Two Postmark credit buckets collapse into one Resend volume plan, simplifying the invoice but coupling campaign and transactional spend.",
      rateLimitDiff: "Per-stream Postmark throttling becomes account-level limits, so bulk broadcasts and password resets now share one rate ceiling.",
      keyTradeoff: "Simpler lowercase payloads and tighter template DX, but you give up stream isolation and some deliverability diagnostics.",
      compare: {
        pricing: {
          from: "Transactional and broadcast credits are allotted and budgeted separately each billing period, with volume tiers per stream.",
          to: "One volume plan covers transactional and broadcast email with included sends and overage, all on a single invoice."
        },
        support: {
          from: "REST API, SMTP, SDKs, and webhooks. No first-party MCP server or CLI.",
          to: "REST API, SMTP, SDKs, webhooks, and first-class React Email support. No first-party MCP server or CLI."
        },
        payload: {
          from: "PascalCase fields: From, To, Subject, HtmlBody, TextBody, MessageStream. Responses return MessageID and submitted_at style fields.",
          to: "Lowercase fields: from, to, subject, html, text, reply_to. Responses return a compact { id }, and an Idempotency-Key header is supported for retries."
        },
        rateLimit: {
          from: "Throttles are applied per server and stream, which isolates bulk campaigns from transactional sends.",
          to: "Limits apply at the account or team level. Campaigns and transactional sends share one ceiling, so schedule bulk batches off peak."
        },
        bestFit: {
          from: "Transactional-heavy products that also run broadcasts and value stream-level isolation and ISP diagnostics.",
          to: "Teams that want one simple API, React Email templates, and a single volume plan for product and marketing email."
        }
      },
      whySwitch: [
        "Lowercase payloads and one send endpoint remove PascalCase mapping and the mandatory MessageStream field.",
        "React Email integration lets templates live as typed components in the same codebase as the product.",
        "One volume plan and one API key simplify billing and secret rotation for small teams."
      ],
      whereWorse: [
        "No stream isolation: a large broadcast competes with password resets for account-level rate limits and sender reputation.",
        "Deliverability analytics and ISP diagnostics are shallower than Postmark’s, so incident triage often needs more manual work.",
        "Webhook verification moves to Svix-style signing and event names change, so existing replay tools need rewiring."
      ],
      breakingChanges: [
        "Auth changes from X-Postmark-Server-Token to Authorization: Bearer re_… at https://api.resend.com/emails.",
        "Payload keys become lowercase: From/To/Subject/HtmlBody/TextBody/ReplyTo become from/to/subject/html/text/reply_to, and MessageStream is removed.",
        "Response MessageID becomes id, and error bodies change from ErrorCode plus Message to Resend’s statusCode, name, and message envelope.",
        "Webhook verification changes to Svix headers (svix-id, svix-timestamp, svix-signature) and event names such as email.delivered and email.bounced.",
        "Postmark’s hard bounce and spam complaint semantics must be mapped explicitly; do not assume Postmark’s inactive recipients map one-to-one to Resend suppressions."
      ],
      envVars: [
        { from: "POSTMARK_SERVER_TOKEN", to: "RESEND_API_KEY", note: "Use a sending-access API key scoped to the domain." },
        { from: "—", to: "RESEND_WEBHOOK_SECRET", note: "Required to verify Svix-signed delivery events." }
      ],
      steps: [
        {
          title: "Map streams to your single Resend account",
          detail: "Document which Postmark stream each email flow uses. Because Resend does not isolate streams at the API limit level, mark campaign paths that need a queue or separate API key."
        },
        {
          title: "Verify the domain in Resend before removing Postmark DNS",
          detail: "Add Resend’s DKIM and SPF records alongside Postmark’s, wait for verification, and only remove Postmark records after the rollback window closes."
        },
        {
          title: "Rewrite the send adapter to lowercase keys",
          detail: "Convert PascalCase fields, drop MessageStream, and translate Postmark’s MessageID into your internal { id } contract. Add an Idempotency-Key derived from the business event for safe retries."
        },
        {
          title: "Replace webhook handling with Svix verification",
          detail: "Verify svix-id, svix-timestamp, and svix-signature against the raw request body, reject timestamps outside your tolerance, and map email.delivered, email.bounced, and email.complained into existing internal events."
        },
        {
          title: "Move bounce and complaint suppressions",
          detail: "Export Postmark’s inactive recipients and complaint list, translate them into Resend suppressions or your own suppression table, and keep the table authoritative regardless of provider."
        },
        {
          title: "Throttle broadcasts and canary transactional mail",
          detail: "Queue bulk campaigns at a rate that leaves headroom for transactional sends. Route password resets to Resend first, compare inbox placement for a day, then move campaigns and remove the Postmark token."
        }
      ],
      rollback: "Flip the send adapter back to Postmark and restore its webhook endpoint. Sync any new bounces or complaints received from Resend back into Postmark’s inactive recipient list before resuming full traffic."
    },
    /* ── Databases & Vectors ────────────────────────────────────────── */
    {
      id: "supabase-mcp-to-postgres-mcp",
      from: "supabase-mcp",
      to: "postgres-mcp",
      category: "data",
      interfaceType: "MCP",
      migrationEffort: "Medium",
      estimate: "45–90 min",
      pricingDiff: "Supabase MCP is included with your project; Postgres MCP is free, but every query runs on database compute and connections you pay for.",
      rateLimitDiff: "Vendor and project quotas become Postgres limits: max_connections, statement_timeout, and your pooler decide throughput.",
      keyTradeoff: "Provider-neutral SQL access and tighter roles, but management tools such as migrations, advisors, and branches disappear.",
      compare: {
        pricing: {
          from: "Included with a Supabase project at no separate MCP charge. Usage draws on the project’s database and management API allowances.",
          to: "The MCP server itself is free and open source. You pay only for the Postgres instance and the compute that runs the MCP process."
        },
        support: {
          from: "Hosted remote MCP at mcp.supabase.com, scoped by project_ref and authorized with OAuth or a personal access token. Exposes table, SQL, migration, advisor, branch, and edge-function tools.",
          to: "Local stdio MCP server started with a Postgres connection string, or a community HTTP wrapper. It typically exposes one generic SQL query tool and no management surface."
        },
        payload: {
          from: "Typed tool results for list_tables, execute_sql, list_migrations, get_advisors, and more. Output is structured for the specific management operation.",
          to: "One query tool returns rows as JSON inside a generic MCP content envelope. There is no schema-aware catalog, advisor output, or migration metadata."
        },
        rateLimit: {
          from: "Governed by Supabase management API and project quotas. A personal access token carries broad account scopes unless you use project-scoped OAuth.",
          to: "No vendor rate limiter. Postgres enforces max_connections, statement_timeout, and role privileges; your pooler decides how many agent workers can connect."
        },
        bestFit: {
          from: "Teams running Supabase end to end that want schema changes, advisors, branches, logs, and SQL available to an agent.",
          to: "Teams that want a minimal, provider-neutral SQL tool for any Postgres and keep migrations in CI rather than in the agent loop."
        }
      },
      whySwitch: [
        "A direct DATABASE_URL removes vendor account tokens; a least-privilege Postgres role defines exactly what the agent can read or write.",
        "The same server works with RDS, Neon, self-hosted Postgres, or Supabase, so the agent tool layer survives a database host change.",
        "A single query tool is easier for the model to choose correctly than a large catalog of account and project management tools."
      ],
      whereWorse: [
        "apply_migration, list_migrations, get_advisors, and branch tools are gone. Schema evolution returns to your CI pipeline and migration files.",
        "The standard query tool runs inside a read-only transaction; enabling writes requires another role, config, and guardrails you maintain.",
        "A local stdio process must sit next to the agent. You give up the hosted URL and OAuth flow and must handle deployment and secrets yourself."
      ],
      breakingChanges: [
        "Connection config changes from a hosted MCP URL plus project_ref and a Supabase token to a DATABASE_URL (direct or session pooler, sslmode=require).",
        "Tool names and schemas change: execute_sql becomes query, and management tools such as apply_migration, get_advisors, and create_branch disappear. Update allowlists and system prompts.",
        "The query tool runs in a read-only transaction by default, so any agent path that expected writes or DDL fails until you configure a separate write-enabled connection.",
        "Result envelopes differ: rows arrive as JSON text inside the MCP content array, not as Supabase’s tool-specific structured output.",
        "Supabase’s transaction pooler (port 6543) does not keep session state needed for some DDL and prepared statements; use the direct connection or session pooler for migration-related work."
      ],
      envVars: [
        { from: "SUPABASE_ACCESS_TOKEN", to: "DATABASE_URL", note: "Use a dedicated Postgres role and SSL. Do not reuse the service-role key." },
        { from: "SUPABASE_PROJECT_REF", to: "—", note: "Removed. The project reference is already part of the database hostname." }
      ],
      steps: [
        {
          title: "List every MCP tool the agent is allowed to call",
          detail: "Export the tool allowlist and note which calls are reads (list_tables, execute_sql SELECT), writes (INSERT/UPDATE), or DDL (apply_migration). Only SQL reads and writes have a direct Postgres MCP equivalent."
        },
        {
          title: "Create a dedicated Postgres role and connection string",
          detail: "Grant only the schemas and verbs the agent needs. Prefer a read-only role for analysis tools, and build the DATABASE_URL with sslmode=require through the direct port or session pooler."
        },
        {
          title: "Register the Postgres MCP server and rewrite the prompt contract",
          detail: "Add the stdio server to your MCP config, rename tool references from execute_sql to query, and remove instructions that ask the model to apply migrations or fetch advisors."
        },
        {
          title: "Normalize the query result envelope",
          detail: "Parse the MCP content array and convert the JSON text payload into the same row shape your agent handled before. Cap returned rows and add a clear error when a write is attempted on the read-only role."
        },
        {
          title: "Move schema changes into CI",
          detail: "Replace agent-triggered apply_migration calls with migration files reviewed in CI. If the agent needs DDL, create a separate break-glass tool with its own role and human approval."
        },
        {
          title: "Test read and write guardrails, then cut over",
          detail: "Run SELECT, INSERT, and DDL attempts against the new MCP server. Confirm reads succeed, unauthorized writes fail cleanly, and statement timeouts are enforced before removing SUPABASE_ACCESS_TOKEN."
        }
      ],
      rollback: "Re-enable the Supabase MCP entry in the MCP config and restore the previous tool allowlist. No data migration is needed because both servers point at the same Postgres database; stop write-enabled Postgres sessions first."
    },
    {
      id: "chromadb-to-weaviate",
      from: "chromadb",
      to: "weaviate",
      category: "data",
      interfaceType: "API",
      migrationEffort: "Medium",
      estimate: "2–4 hours",
      pricingDiff: "Local Chroma is free and Cloud uses usage credits; Weaviate adds managed cluster instance costs where idle capacity is still billable.",
      rateLimitDiff: "Chroma Cloud request quotas give way to per-cluster resource throttling, so bulk imports need client-side batching and backoff.",
      keyTradeoff: "Native hybrid search and horizontal scale, but a declared schema, UUID constraints, and different filter and score semantics.",
      compare: {
        pricing: {
          from: "Open-source single-node Chroma is free, Chroma Cloud uses usage-based credits, and self-hosted server costs are infrastructure-only.",
          to: "Open-source Weaviate is free to self-host; Weaviate Cloud bills by instance size or flex credits, so provisioned capacity is paid for even when query volume is low."
        },
        support: {
          from: "Python and JS SDKs, an embedded persistent client, REST server mode, and a CLI for starting servers. Collections are created and queried directly through the SDK.",
          to: "REST, GraphQL, and gRPC APIs with official SDKs and a CLI. Schemas, vectorizers, and index settings are declared on the server; Cloud adds managed backups and replication."
        },
        payload: {
          from: "query() takes query_embeddings or query_texts plus n_results, where, and include. Results come back as nested lists of ids, distances, documents, and metadatas.",
          to: "Collections declare properties and a vectorizer. Queries use nearVector, nearText, or hybrid with limit and where filters. Responses live under data.Get.<Collection> with scores in _additional."
        },
        rateLimit: {
          from: "Cloud plans cap requests and storage by plan tier; embedded clients are limited only by local CPU and memory.",
          to: "Cloud clusters throttle by resource usage and request rate. Batch imports and long hybrid queries compete for the same resources, so monitor queue pressure during backfills."
        },
        bestFit: {
          from: "Prototypes and small-to-medium RAG services that want a document-centric collections API and an embedded start.",
          to: "Production workloads that need replication, multitenancy, hybrid keyword plus vector retrieval, and a managed or self-hosted cluster."
        }
      },
      whySwitch: [
        "Built-in hybrid search combines BM25 keyword ranking with vector similarity, which recovers exact IDs, error codes, and product names dense retrieval misses.",
        "Replication, horizontal scaling, and native multitenancy are first-class, instead of application-level workarounds around a single node.",
        "The same engine runs self-hosted or as a managed cloud, so moving from prototype to production does not require a second data-layer rewrite."
      ],
      whereWorse: [
        "You must declare a schema and vectorizer before importing; changing vector dimensions or distance metrics means reindexing.",
        "Filter syntax and result shapes differ substantially, so every where clause and score threshold needs review and re-tuning.",
        "Operations are heavier: self-hosting means more configuration, and managed cluster bills do not shrink to zero when the agent is idle like an embedded client does."
      ],
      breakingChanges: [
        "Collection creation changes: Chroma’s create_collection with metadata such as hnsw:space becomes a Weaviate collection schema with typed properties, a vectorizer, and vector index settings.",
        "IDs must be UUIDs in Weaviate, while Chroma accepts arbitrary strings. Generate deterministic UUIDv5 values from your existing IDs and keep a mapping column for lookups.",
        "Chroma stores documents, embeddings, and metadatas in separate add() fields; Weaviate objects carry properties and a vector together, so documents become a text property and metadata keys become typed properties.",
        "Queries change from collection.query(query_embeddings, n_results, where, include) to nearVector or hybrid search with limit and Weaviate filters; distance scores move under _additional and must be re-thresholded.",
        "Chroma’s embedding function is not imported. Either configure a Weaviate vectorizer module or compute vectors yourself and supply them with each object."
      ],
      envVars: [
        { from: "CHROMA_HOST", to: "WEAVIATE_URL", note: "Full HTTPS cluster URL, including the scheme and port expected by your Weaviate client." },
        { from: "CHROMA_API_KEY", to: "WEAVIATE_API_KEY", note: "Weaviate Cloud API key, exchanged for an access token by the client." },
        { from: "CHROMA_TENANT", to: "—", note: "Removed. Use Weaviate tenants or separate collections only if you need isolation." }
      ],
      steps: [
        {
          title: "Inventory collections, dimensions, and metadata keys",
          detail: "For each Chroma collection, record document count, embedding model and dimension, distance space, and every metadata key with its type. Choose a Weaviate vector index setting that matches your recall and latency targets."
        },
        {
          title: "Design the Weaviate schema before moving data",
          detail: "Create a collection with typed properties for each metadata field, a text property for the document, and explicit vectorizer or vector settings. Confirm the distance metric now, because changing it later requires reindexing."
        },
        {
          title: "Write an idempotent backfill script",
          detail: "Page through Chroma with get(include=[...]), map each record to a UUID (for example uuid5 of the Chroma ID), and import in batches. Store the original Chroma ID as a property so lookups still work."
        },
        {
          title: "Recreate queries and filters",
          detail: "Convert query_embeddings calls to nearVector and text-only calls to nearText or hybrid. Translate where dictionaries into Weaviate filter objects, then re-tune score thresholds against a labeled query set."
        },
        {
          title: "Dual-write during a shadow window",
          detail: "Write new documents to both stores, serve reads from Chroma, and shadow-run production queries against Weaviate. Compare top-k overlap, latency, and hybrid results for exact-term queries before switching reads."
        },
        {
          title: "Flip reads, backfill stragglers, and retire Chroma",
          detail: "Cut reads to Weaviate, keep dual-writes for one full cycle to catch missed updates, then stop Chroma writes and remove CHROMA_HOST, CHROMA_API_KEY, and the Chroma client dependency."
        }
      ],
      rollback: "Switch reads back to Chroma while dual-writes are still active. Backfill any documents written only to Weaviate using the original-ID property, then keep the schema and backfill script around until the retirement review is complete."
    },
    {
      id: "chromadb-to-lancedb",
      from: "chromadb",
      to: "lancedb",
      category: "data",
      interfaceType: "CLI",
      migrationEffort: "High",
      estimate: "4–8 hours",
      pricingDiff: "Chroma server or Cloud credits are replaced by object storage plus compute; embedded LanceDB has no server invoice, but you own indexing and backups.",
      rateLimitDiff: "Service-side quotas disappear. Disk or object-store latency and your own writer locking become the real throughput ceiling.",
      keyTradeoff: "Serverless in-process reads and columnar scans, but you trade collections and embedding functions for explicit Arrow schemas and single-writer discipline.",
      compare: {
        pricing: {
          from: "Open-source Chroma is free to self-host; Chroma Cloud is usage-credit based, with managed capacity or request and storage components.",
          to: "Embedded and open source. Cost is limited to local disk or object storage, compute, and optional managed LanceDB offerings if you choose them."
        },
        support: {
          from: "Python and JS SDKs, local persistent client, REST server mode, and a CLI for running servers. Embedding functions can be attached to collections.",
          to: "Python, JS, and Rust SDKs plus a CLI for local tables. It runs in-process by default, with an optional server mode rather than a required service boundary."
        },
        payload: {
          from: "Collections hold documents, embeddings, and metadata. query() accepts query_embeddings, n_results, where, and include, returning nested lists.",
          to: "Tables are Arrow schemas with a fixed-size vector column and typed scalar columns. table.search(vector).limit(k).where(predicate).toArray() returns rows as an Arrow-backed result."
        },
        rateLimit: {
          from: "Cloud and server quotas apply per plan; embedded clients are bounded by the host process.",
          to: "No service rate limiter. Queries compete for local CPU and IO or object-store requests, and concurrent writers to the same table need external coordination."
        },
        bestFit: {
          from: "Multi-tenant applications that want a server boundary, collections API, and a managed cloud upgrade path.",
          to: "Single-tenant RAG services, edge or in-process agents, and batch indexing pipelines that want zero server operations and fast columnar scans."
        }
      },
      whySwitch: [
        "There is no always-on database service: LanceDB runs inside the agent process and persists to local disk or S3-compatible object storage.",
        "The columnar Lance format keeps filtered and batch workloads fast without sizing HNSW memory for a standalone service.",
        "Versioned dataset directories simplify local development, CI fixtures, and backups: copy the table directory instead of orchestrating snapshots."
      ],
      whereWorse: [
        "Chroma’s document-centric collections and built-in embedding functions are gone. You define an Arrow schema, compute embeddings, and supply vectors explicitly.",
        "Single-writer discipline is required: multiple agent workers cannot safely append to one table without a coordinator or per-worker tables.",
        "There is no multi-tenant RBAC server by default. If agents must be isolated by customer, you build table separation or move to a managed offering."
      ],
      breakingChanges: [
        "Data model: collections with documents and metadata become an Arrow table with a fixed-size vector column; every metadata key becomes a typed scalar column and missing keys need defaults.",
        "Insert path: Chroma’s add(documents, embeddings, metadatas, ids) becomes table.add(records), and you compute embeddings before insertion because embedding_function is not carried over.",
        "Query API: collection.query(query_embeddings, n_results, where, include) becomes table.search(vector).limit(k).where(SQL-like predicate).toArray(); Chroma’s JSON where operators do not translate one-to-one.",
        "Distance metric defaults to L2 unless you configure cosine on the vector column or index. Re-check ordering and thresholds after setting the metric.",
        "ID semantics change: Chroma upsert-like add behavior becomes explicit add versus merge_insert. Decide whether duplicate IDs should error, overwrite, or version."
      ],
      envVars: [
        { from: "CHROMA_HOST", to: "LANCEDB_URI", note: "A local directory path such as ./data/lancedb, or an s3:// URI when using object storage." },
        { from: "CHROMA_API_KEY", to: "—", note: "Removed. For remote object storage, use standard cloud credentials such as AWS_ACCESS_KEY_ID and AWS_SECRET_ACCESS_KEY." },
        { from: "CHROMA_COLLECTION", to: "LANCEDB_TABLE", note: "Rename to the table name you use in LanceDB; table names replace collections." }
      ],
      steps: [
        {
          title: "Freeze the schema and list every metadata key",
          detail: "Export collection counts, vector dimensions, embedding model, and metadata keys with observed types. Decide defaults for missing values and whether metadata stays as columns or partially as JSON."
        },
        {
          title: "Choose cosine explicitly and create the table",
          detail: "Define an Arrow or Pydantic schema with a fixed-size vector column and typed metadata fields. Create the table with cosine distance configured and confirm dimension mismatches fail loudly."
        },
        {
          title: "Backfill embeddings and rows in batches",
          detail: "Read Chroma in pages, recompute embeddings with your current model or reuse stored vectors if dimensions match, and write batches with table.add. Keep the original Chroma ID as a column for traceability."
        },
        {
          title: "Rewrite filters, search calls, and scoring",
          detail: "Replace each Chroma where dictionary with a SQL-like predicate string, convert n_results to limit, and test distance thresholds with the cosine metric enabled. Add prefix and full-text indexes only where query plans justify them."
        },
        {
          title: "Introduce a single-writer boundary",
          detail: "Route all writes through one ingestion worker or serialize per-table writes with a lock. Give each ephemeral agent a read-only handle so concurrent runs cannot corrupt or race on writes."
        },
        {
          title: "Shadow reads and rehearse restore",
          detail: "Replay production queries against LanceDB and compare top-k overlap and latency with Chroma. Restore a table from an object-store copy in a staging run, then flip reads, drain dual-writes, and remove Chroma dependencies."
        }
      ],
      rollback: "Keep Chroma read-only and intact through the shadow window and for one week after cutover. Because CHROMA_* variables stay in the secret store until sign-off, rollback is a connection-string switch plus replaying writes from the LanceDB change log."
    },
    /* ── Payments & Billing ─────────────────────────────────────────── */
    {
      id: "stripe-to-lemon-squeezy",
      from: "stripe",
      to: "lemon",
      category: "billing",
      interfaceType: "API",
      migrationEffort: "High",
      estimate: "1–2 days",
      pricingDiff: "About 2.9% + 30¢ per domestic card becomes roughly 5% + 50¢ as merchant of record, trading higher fees for outsourced tax and compliance.",
      rateLimitDiff: "Generous Stripe burst limits become tighter account-level API limits, and webhook handlers must acknowledge fast while tolerating duplicate deliveries.",
      keyTradeoff: "Lemon Squeezy handles tax and invoices as merchant of record, but checkout, subscriptions, webhooks, and JSON:API payloads all change.",
      compare: {
        pricing: {
          from: "Card fees around 2.9% + 30¢ for domestic payments, more for international cards and optional Billing add-ons. You are merchant of record and remit tax yourself.",
          to: "Roughly 5% + 50¢ per transaction at the time of writing. Lemon Squeezy acts as merchant of record, handling sales tax, VAT, invoices, fraud review, and remittance."
        },
        support: {
          from: "REST API, official SDKs, a CLI for local webhook forwarding and fixture generation, and agent/MCP tooling. Checkout Sessions, PaymentIntents, Billing, and Subscriptions cover every flow.",
          to: "REST API following JSON:API conventions for products, variants, checkouts, subscriptions, and orders, plus webhooks. No first-party CLI or MCP server; agent tools call REST directly."
        },
        payload: {
          from: "Form-encoded requests with nested objects such as line_items and subscription_data, or SDK helpers. Responses use typed objects (checkout.session, subscription, invoice) with expandable fields.",
          to: "JSON:API requests use data.type, data.attributes, and data.relationships. Responses wrap resources in data.id and data.attributes, and money amounts are integer cents serialized as strings."
        },
        rateLimit: {
          from: "Per-key request limits with documented headers and burst capacity. Idempotency-Key headers make retries safe.",
          to: "Account-level API limits that are tighter on catalog writes. Webhooks must return 2xx quickly and are retried on failure, so processing belongs in an async queue with idempotent handlers."
        },
        bestFit: {
          from: "SaaS businesses that want full control of checkout, billing logic, invoicing, and payment methods as merchant of record.",
          to: "Small software teams that want to stop managing sales tax and VAT and will pay a higher per-transaction fee for a simpler merchant-of-record model."
        }
      },
      whySwitch: [
        "The merchant-of-record model moves sales tax, VAT, invoice compliance, and remittance off your finance roadmap.",
        "Hosted checkout links and a customer portal cover global payments and subscriptions with less custom billing UI.",
        "Discount codes, affiliate tooling, and subscription plans are built in, which is enough for many software products without a billing team."
      ],
      whereWorse: [
        "The headline take rate is nearly double on small transactions: about 5% + 50¢ versus roughly 2.9% + 30¢, which compounds quickly at volume.",
        "JSON:API payloads and a catalog built on products and variants replace Stripe’s Price and PaymentIntent model; every server call and database mapping changes.",
        "Custom billing logic, multi-processor routing, and complex invoicing are constrained by the merchant-of-record model; account reviews or payout holds can pause money you have already earned."
      ],
      breakingChanges: [
        "Auth and transport change: form-encoded requests to api.stripe.com with a Stripe secret key become JSON:API requests to api.lemonsqueezy.com/v1 with Authorization: Bearer and Accept: application/vnd.api+json.",
        "Catalog mapping changes from Stripe Product plus Price IDs to Lemon Squeezy Product plus Variant IDs. Checkout code references numeric store and variant IDs, not price IDs.",
        "Checkout Sessions are replaced by POST /v1/checkouts with JSON:API relationships for store and variant plus checkout_data; redirect customers using data.attributes.url.",
        "There is no PaymentIntent or SetupIntent object. Handlers for payment_intent.succeeded and invoice.paid must move to Lemon Squeezy order, subscription, and subscription-invoice events such as order_created and subscription_payment_success.",
        "Webhooks switch from Stripe-Signature (timestamp plus HMAC of timestamp.payload) to an X-Signature HMAC-SHA256 hex digest of the raw request body. Compute it over the exact raw bytes and compare in constant time.",
        "Existing Stripe subscribers cannot be imported with their stored cards. Keep Stripe billing for legacy subscribers or require them to check out again through Lemon Squeezy."
      ],
      envVars: [
        { from: "STRIPE_SECRET_KEY", to: "LEMONSQUEEZY_API_KEY", note: "New API key scoped to the store." },
        { from: "STRIPE_WEBHOOK_SECRET", to: "LEMONSQUEEZY_WEBHOOK_SECRET", note: "Signing secret shown when the webhook is created; it is not portable from Stripe." },
        { from: "STRIPE_PRICE_ID_PRO", to: "LEMONSQUEEZY_VARIANT_ID_PRO", note: "Numeric variant ID string. Rename per plan and remove Stripe price IDs." },
        { from: "—", to: "LEMONSQUEEZY_STORE_ID", note: "New required store identifier for checkout and catalog calls." }
      ],
      steps: [
        {
          title: "Map every product, price, and entitlement",
          detail: "List each Stripe product and price used by checkout, then decide the Lemon Squeezy product and variant that replaces it. Record which plan grants which feature so entitlement checks can be rewritten against a new ID set."
        },
        {
          title: "Create the store, variants, tax settings, and payout account",
          detail: "Configure products, subscription variants, tax categories, and payout details in Lemon Squeezy. Enable test mode and generate a test API key before touching production code."
        },
        {
          title: "Decide the fate of existing Stripe subscribers",
          detail: "Lemon Squeezy cannot import live Stripe subscriptions with saved payment methods. Choose one path: leave existing subscribers on Stripe until they churn, run both providers indefinitely, or ask customers to re-subscribe during a defined window."
        },
        {
          title: "Rewrite checkout and subscription state mapping",
          detail: "Replace Checkout Session creation with a Lemon Squeezy checkout call. Translate every Stripe subscription status into your internal state machine, including past_due, paused, cancelled, and unpaid equivalents, before writing any entitlement code."
        },
        {
          title: "Replace webhook verification and handlers",
          detail: "Capture the raw request body, verify X-Signature with the signing secret, and enqueue events for async processing. Deduplicate on event name plus resource ID, then map order_created, subscription_created, subscription_updated, subscription_cancelled, and payment events to your handlers."
        },
        {
          title: "Run a test-mode purchase and a low-risk canary",
          detail: "Complete test purchases for monthly, annual, refund, and cancellation paths. Then route a small percentage of new checkouts to Lemon Squeezy, reconcile revenue and entitlements daily, and retire Stripe checkout code only after the parallel-run window."
        }
      ],
      rollback: "Keep Stripe products and webhook endpoints active while new checkouts canary through Lemon Squeezy. On rollback, point new checkouts back to Stripe, keep Lemon Squeezy webhooks running for existing orders, and reconcile entitlements from both systems until no active Lemon Squeezy subscriptions remain."
    },
    {
      id: "stripe-to-polar",
      from: "stripe",
      to: "polar",
      category: "billing",
      interfaceType: "API",
      migrationEffort: "High",
      estimate: "1–2 days",
      pricingDiff: "About 2.9% + 30¢ per domestic card becomes roughly 4% + 40¢ as merchant of record, with tax and invoice handling included.",
      rateLimitDiff: "Per-key Stripe burst limits become organization-scoped Polar API limits, and Standard Webhooks retries require idempotent, queued handlers.",
      keyTradeoff: "A clean, developer-first merchant-of-record API with benefits, but higher fees, no PaymentIntents, and a different webhook signature scheme.",
      compare: {
        pricing: {
          from: "Around 2.9% + 30¢ for domestic cards plus optional Billing add-ons. You are merchant of record and manage tax registrations and remittance.",
          to: "Around 4% + 40¢ per transaction at the time of writing. Polar is merchant of record and handles sales tax, VAT, invoices, and the customer billing portal."
        },
        support: {
          from: "REST API, official SDKs, a CLI, and agent/MCP tooling, with Checkout Sessions, PaymentIntents, Subscriptions, Billing, and webhooks.",
          to: "REST API and SDKs for products, checkout sessions, subscriptions, customers, benefits, and webhooks. No first-party CLI or MCP server; the OpenAPI spec makes custom agent tools straightforward."
        },
        payload: {
          from: "Form-encoded requests and expandable Stripe objects such as checkout.session, subscription, and invoice, with integer-cent amounts.",
          to: "JSON requests and snake_case resources such as checkout.session, subscription, order, product, and benefit. Prices appear as amount and currency fields on products or subscriptions."
        },
        rateLimit: {
          from: "Per-key request limits with burst capacity and idempotency keys for safe retries.",
          to: "Organization-scoped API limits. Webhooks follow Standard Webhooks with webhook-id, webhook-timestamp, and webhook-signature headers and are retried, so handlers must be idempotent."
        },
        bestFit: {
          from: "Businesses that want maximum control over payment flows, billing logic, and global payment methods.",
          to: "Developer-led software businesses that want merchant-of-record tax handling, seat- or usage-based pricing, and a compact API-first billing layer."
        }
      },
      whySwitch: [
        "Merchant-of-record handling removes sales tax, VAT, and invoice paperwork from your team.",
        "Benefits attach entitlements such as license keys, files, or community roles directly to products, replacing custom fulfillment code.",
        "The API is compact and modern: products, checkouts, subscriptions, and orders are enough to launch most software billing flows."
      ],
      whereWorse: [
        "The headline fee is higher: about 4% + 40¢ versus roughly 2.9% + 30¢, and the gap matters on high volume or low-ticket plans.",
        "There is no PaymentIntent or SetupIntent equivalent. Custom payment flows built on Stripe Elements, off-session charges, or manual capture must be redesigned around hosted checkout.",
        "The ecosystem is smaller: fewer payment methods, fewer third-party integrations, and less mature invoicing than Stripe’s."
      ],
      breakingChanges: [
        "Transport and payloads change: Stripe’s form-encoded calls to api.stripe.com become JSON requests to https://api.polar.sh/v1 with an organization access token as Authorization: Bearer.",
        "Catalog mapping changes from Product plus Price IDs to Polar products with fixed or metered prices; checkout passes product IDs in products[] and the subscription or one-time behavior comes from product configuration.",
        "Checkout Sessions become POST /v1/checkouts/ with products[], success_url, and optional customer fields. Redirect customers using the returned url.",
        "Webhooks move from Stripe-Signature to Standard Webhooks headers (webhook-id, webhook-timestamp, webhook-signature). Verify the HMAC over id.timestamp.body before parsing.",
        "Event names and objects change: payment_intent.succeeded and invoice.paid are replaced by Polar subscription and order events such as subscription.active and order.paid; no PaymentIntent exists.",
        "Existing Stripe subscribers cannot be imported with saved cards; they must remain on Stripe until churn or re-subscribe through Polar."
      ],
      envVars: [
        { from: "STRIPE_SECRET_KEY", to: "POLAR_ACCESS_TOKEN", note: "Organization access token, not a personal token, so rotation is centralized." },
        { from: "STRIPE_WEBHOOK_SECRET", to: "POLAR_WEBHOOK_SECRET", note: "Endpoint signing secret for Standard Webhooks verification." },
        { from: "STRIPE_PRICE_ID_PRO", to: "POLAR_PRODUCT_ID_PRO", note: "Polar product identifier; prices live on the product or are passed at checkout." }
      ],
      steps: [
        {
          title: "Map products, prices, and entitlements to Polar",
          detail: "List every Stripe product and price used in checkout and map each to a Polar product with fixed or metered pricing. Decide which benefits, such as license keys or files, should be granted automatically."
        },
        {
          title: "Set up the organization and test checkout",
          detail: "Configure payout and tax details in Polar, create test products, and complete a test-mode checkout. Confirm what success_url receives and how the customer portal is reached."
        },
        {
          title: "Choose how existing Stripe subscribers are handled",
          detail: "Saved cards cannot be transferred, so pick one: keep legacy subscribers on Stripe, run both providers indefinitely, or ask customers to re-subscribe during a migration window. Document the choice in your runbook."
        },
        {
          title: "Replace checkout calls and rewrite entitlement mapping",
          detail: "Swap Checkout Session creation for Polar checkout creation with products[] and success_url. Map Polar subscription statuses and order events into your internal entitlement state instead of reading Stripe status fields."
        },
        {
          title: "Implement Standard Webhooks verification and idempotent handlers",
          detail: "Verify webhook-id, webhook-timestamp, and webhook-signature against the raw body, reject stale timestamps, enqueue events, and deduplicate on webhook-id. Route order.paid, subscription.active, subscription.updated, and subscription.canceled to the new handlers."
        },
        {
          title: "Canary new checkouts, reconcile, then decommission Stripe checkout",
          detail: "Send a small share of new checkouts to Polar and reconcile orders, refunds, and entitlement grants daily. After at least one billing cycle, move all new checkouts and remove Stripe checkout secrets while leaving legacy Stripe webhooks running for remaining subscribers."
        }
      ],
      rollback: "Keep Stripe configured for new checkouts during the canary window. On rollback, switch checkout creation back to Stripe, leave Polar webhooks active for any Polar subscriptions, and reconcile entitlements from both providers until those subscriptions end."
    },
    /* ── Browser & Sandboxes ────────────────────────────────────────── */
    {
      id: "browser-use-to-playwright",
      from: "browser-use",
      to: "playwright",
      category: "browser",
      interfaceType: "CLI",
      migrationEffort: "High",
      estimate: "1–3 days",
      pricingDiff: "Per-step LLM tokens and cloud task credits give way to open-source Playwright plus browser compute; cost becomes engineering and infrastructure.",
      rateLimitDiff: "Cloud task concurrency caps disappear; your ceiling becomes browser fleet size, proxy pool, target-site rate limits, and bot defenses.",
      keyTradeoff: "Deterministic, cheap-at-volume automation replaces LLM-driven browsing, but every flow becomes code your team must script and maintain.",
      compare: {
        pricing: {
          from: "The library is open source, but production agents spend on LLM tokens per step and, with Browser Use Cloud, task credits priced by compute and model usage.",
          to: "Open source and free to use. Costs are browser compute, CI minutes, proxies, and engineering time spent writing and maintaining selectors and flows."
        },
        support: {
          from: "Python library with agent and controller abstractions, a cloud API, and task-runner style CLI usage. Supports multiple LLM providers and custom tools.",
          to: "Node, Python, and Java libraries with a test runner, codegen, trace viewer, and CLI. An official MCP server also lets agents drive a real browser when needed."
        },
        payload: {
          from: "The agent receives a natural-language task, observes DOM or screenshots, chooses actions step by step, and returns a final result plus action history.",
          to: "Your code drives explicit locators, assertions, and network waits. Results are typed values you extract; there is no built-in planner unless you add one on top."
        },
        rateLimit: {
          from: "Cloud concurrency and task-duration limits apply. Local runs are bounded by LLM provider rate limits and the host machine.",
          to: "No vendor rate limits. Throughput is bounded by CPU and RAM per browser context, your proxy pool, and target-site anti-bot and rate controls."
        },
        bestFit: {
          from: "Exploratory or long-tail browsing tasks where scripting every site is not economical and low volume justifies token spend.",
          to: "Known, repeatable flows such as login, invoice download, form filling, and regression checks that must be fast, deterministic, and cheap at volume."
        }
      },
      whySwitch: [
        "Deterministic flows fail at a specific assertion instead of silently choosing an unexpected path, which makes incidents reproducible.",
        "Marginal cost per run drops to browser compute: no per-step model tokens and no cloud task credits.",
        "Playwright’s trace viewer, codegen, and parallel test runner provide purpose-built debugging and CI workflows that an LLM loop does not replace."
      ],
      whereWorse: [
        "Every flow and selector becomes code you own. A site redesign breaks scripts until a developer updates them.",
        "There is no natural-language generalization out of the box; for open-ended tasks you must bring back an LLM planner or use Playwright’s MCP server with a model.",
        "Anti-bot challenges and CAPTCHAs that a managed agent service absorbs with stealth and proxy infrastructure become your operational problem.",
        "The initial migration is slow: a flow with fifteen steps can take hours to script, stabilize waits, and verify across locales."
      ],
      breakingChanges: [
        "Execution model flips from Agent(task=\"...\", llm=...) to explicit browser, context, and page code. Natural-language task input disappears from the tool contract.",
        "Session handling changes from Browser Use Cloud profiles to Playwright storage_state files or persistent user_data_dir directories. Secret management moves fully in-house.",
        "The result contract changes from AgentHistoryList and free-form final text to typed values extracted with locators, so the adapter must map back to the agent-facing output schema.",
        "Action handling changes: controller actions selected by the model become auto-waiting locators and explicit waits, with no LLM retry when a selector misses.",
        "Cost tracking must be rebuilt: remove per-task token budgets and add browser runtime, concurrency, and CI duration metrics instead."
      ],
      envVars: [
        { from: "BROWSER_USE_API_KEY", to: "—", note: "Removed for local Playwright runs. Delete it once no exploratory flows remain on Browser Use Cloud." },
        { from: "OPENAI_API_KEY", to: "—", note: "Only remove if this key was dedicated to Browser Use planning; Playwright itself needs no model key." },
        { from: "—", to: "PLAYWRIGHT_BROWSERS_PATH", note: "Optional. Pin the shared browser install directory in containers so deploys do not redownload Chromium." }
      ],
      steps: [
        {
          title: "Inventory flows and rank them by repeatability",
          detail: "List every task currently given to Browser Use, the sites involved, inputs, outputs, and monthly volume. Move stable, high-volume flows first; keep exploratory tasks on Browser Use until a scripted equivalent is proven."
        },
        {
          title: "Capture authentication without exporting raw credentials",
          detail: "For each site, decide between a scripted login that reads secrets from a vault and a saved storage_state.json refreshed by a scheduled job. Never hard-code usernames or passwords in flow code."
        },
        {
          title: "Rewrite flows with user-facing locators and web-first assertions",
          detail: "Prefer getByRole, getByLabel, and getByText over brittle CSS chains. Replace arbitrary sleeps with expect(...).toBeVisible() or waitForResponse so scripts survive slow network days."
        },
        {
          title: "Wrap each flow in the existing agent tool adapter",
          detail: "Keep the tool name and input schema the model already calls. Inside, validate inputs, run the Playwright function with a hard timeout, and return the same output shape as the old Browser Use task result."
        },
        {
          title: "Stand up deterministic browser infrastructure",
          detail: "Install a pinned Playwright version and browsers in a container image, cap concurrent contexts, configure egress proxies if targets require them, and retain traces and videos for failed runs."
        },
        {
          title: "Shadow-compare success, latency, and cost before retiring the key",
          detail: "Run scripted and Browser Use versions on the same inputs. Track success rate, p95 latency, repair frequency, and cost per run; cut over flow by flow, and delete BROWSER_USE_API_KEY once no fallbacks remain."
        }
      ],
      rollback: "Keep the Browser Use tool registered behind a per-flow feature flag during the shadow window. If a script’s success rate drops below the agent baseline, route that flow back to Browser Use while keeping captured traces for the fix."
    },
    {
      id: "browserbase-to-steel",
      from: "browserbase",
      to: "steel",
      category: "browser",
      interfaceType: "API",
      migrationEffort: "Medium",
      estimate: "2–4 hours",
      pricingDiff: "Browserbase bills per browser-hour on plan tiers; Steel can be self-hosted on your own compute or used as managed cloud sessions with usage-based billing.",
      rateLimitDiff: "Plan-level Browserbase concurrency caps give way to your own compute limits when self-hosting Steel, or to Steel Cloud’s session quotas when managed.",
      keyTradeoff: "A self-host escape hatch and direct CDP control, but self-hosted Steel makes browser upgrades, proxies, and session cleanup your responsibility.",
      compare: {
        pricing: {
          from: "Browser-hours billed per plan with included volume and overage. Stealth, proxies, and verified browsers are bundled according to tier.",
          to: "Open-source server that runs on your own compute, or managed cloud sessions billed by usage. Self-hosting trades subscription fees for infrastructure and upgrade effort."
        },
        support: {
          from: "REST API and SDKs for Playwright, Puppeteer, and Stagehand. Sessions, contexts, extensions, proxies, and live view are managed features.",
          to: "REST API, SDKs, and a CLI for local runs. Steel exposes a Sessions API and direct CDP endpoints, and its open-source core can be self-hosted behind your own base URL."
        },
        payload: {
          from: "Creating a session returns an id and connectUrl; your CDP client attaches through Playwright or Puppeteer. Session metadata includes region, status, and usage.",
          to: "Creating a session returns an id, a CDP websocket URL, and a debug viewer URL. You attach your own Playwright or Puppeteer client; context persistence and file transfer are handled through session APIs or client-side state."
        },
        rateLimit: {
          from: "Plan-level concurrent session limits and browser-hour allowances, with 429 responses when concurrency is saturated.",
          to: "Self-hosted: no vendor limiter, only host CPU, memory, and your own queue. Cloud: concurrent session quotas by plan, so retry creation with backoff during bursts."
        },
        bestFit: {
          from: "Teams that want managed browser infrastructure with proxies, stealth, and observability without running browser images themselves.",
          to: "Teams that want an open-source browser API they can self-host for data residency or cost control, while keeping a managed cloud option."
        }
      },
      whySwitch: [
        "The open-source core can run inside your own VPC when compliance or data-residency rules forbid third-party browser sessions.",
        "Steel exposes CDP directly, so existing Playwright and Puppeteer logic keeps working after changing the connection URL.",
        "Self-hosting removes per-browser-hour margin and lets you size concurrency for steady workloads instead of plan tiers."
      ],
      whereWorse: [
        "Self-hosting moves browser image updates, Chromium security patches, session cleanup, and scaling onto your team.",
        "Browserbase’s managed stealth and proxy pools are more turnkey; self-hosted Steel may succeed less often on protected sites unless you supply equivalent proxies and patches.",
        "Observability is less packaged on the open-source path: session replay, metrics, and log retention become services you add and operate."
      ],
      breakingChanges: [
        "Auth and base URL change: X-BB-API-Key plus a project ID at api.browserbase.com becomes Authorization: Bearer with a Steel API key at your Steel base URL. Project scoping via projectId disappears.",
        "Session creation payloads differ, and response fields for the CDP endpoint are named differently. Read the returned session object and pass its websocket URL to chromium.connectOverCDP instead of reusing connectUrl.",
        "Browserbase Contexts do not transfer. Replace context IDs with Playwright storage_state files stored in your own bucket or a Steel-supported session flow.",
        "Proxy configuration changes from Browserbase’s bundled proxy flags and geolocation options to a Steel proxy object with explicit server, username, and password fields.",
        "Concurrency errors and session timeouts have different error shapes and defaults; rewrite retry logic and verify idle-session limits on the Steel deployment."
      ],
      envVars: [
        { from: "BROWSERBASE_API_KEY", to: "STEEL_API_KEY", note: "Bearer token for Steel Cloud or your self-hosted deployment." },
        { from: "BROWSERBASE_PROJECT_ID", to: "—", note: "Removed. Steel keys are scoped by organization or project in the server configuration." },
        { from: "—", to: "STEEL_BASE_URL", note: "Required when self-hosting; point at your Steel API deployment. Cloud callers use the Steel cloud URL." }
      ],
      steps: [
        {
          title: "Inventory session shapes and CDP entry points",
          detail: "List every place you create a Browserbase session, attach a CDP client, persist context, or pass proxy settings. Note which flows need authenticated state and which are anonymous."
        },
        {
          title: "Stand up Steel Cloud or self-hosted Steel in staging",
          detail: "For self-hosting, deploy the Steel server and browser image with enough shared memory and CPU for your target concurrency. For cloud, create an API key and confirm the base URL."
        },
        {
          title: "Rewrite session creation and CDP attach",
          detail: "Replace the Browserbase client with a small Steel client that authenticates with Bearer, creates a session, reads the websocket URL, and attaches Playwright with connectOverCDP. Normalize session IDs before they reach agent code."
        },
        {
          title: "Move context and proxy configuration out of Browserbase",
          detail: "Recreate persisted logins as storage_state files or scripted logins, store them in your own secret store, and pass proxies explicitly in Steel’s expected shape."
        },
        {
          title: "Resize concurrency and retry logic",
          detail: "Measure how many simultaneous sessions your Steel deployment sustains before latency or memory spikes. Set a queue and retry policy for capacity errors, and confirm idle session cleanup stops runaway costs."
        },
        {
          title: "Shadow a protected and an unprotected target, then cut over",
          detail: "Run five representative tasks against both providers. Compare success rate, session startup time, and bandwidth, then move traffic by percentage and decommission BROWSERBASE_API_KEY once no contexts remain on Browserbase."
        }
      ],
      rollback: "Keep Browserbase sessions and context storage readable for one release cycle. On rollback, switch session creation back to Browserbase and re-authenticate any accounts whose storage_state was refreshed only in Steel."
    },
    {
      id: "e2b-to-daytona",
      from: "e2b",
      to: "daytona",
      category: "browser",
      interfaceType: "CLI",
      migrationEffort: "Medium",
      estimate: "3–6 hours",
      pricingDiff: "Both bill sandbox compute, but Daytona depends more on allocated vCPU and memory plus auto-stop discipline; E2B’s short-lived code-interpreter defaults are cheaper to leave unattended.",
      rateLimitDiff: "E2B plan concurrency and default timeouts become Daytona organization quotas and auto-stop intervals, so warm pools and keepalives need re-tuning.",
      keyTradeoff: "Declarative images, volumes, and multi-language SDKs, but no drop-in code-interpreter helper layer and a full rewrite of templates and process calls.",
      compare: {
        pricing: {
          from: "Usage-based compute credits with plan tiers. Sandboxes bill while running, with per-sandbox vCPU, memory, and disk limits and a timeout ceiling.",
          to: "Resource-based billing by sandbox vCPU and memory for the time it runs. Auto-stop intervals, snapshots, and persistent volumes are the main controls on monthly spend."
        },
        support: {
          from: "Python and JS SDKs, a CLI, and a REST API. Templates are built from Dockerfiles, and sandboxes expose filesystem, process, and code-execution helpers.",
          to: "Python, TypeScript, Go, and Ruby SDKs with a CLI and REST API. Sandboxes come from declarative images or snapshots and expose filesystem, process, session, and preview-link APIs."
        },
        payload: {
          from: "Sandbox.create(template=...) returns a sandbox with files.write and files.read, commands.run, and code-interpreter helpers. Command results include stdout, stderr, and exit code.",
          to: "daytona.create() returns a sandbox with fs upload and download helpers, process.executeCommand or session-based execution, and preview links. Streaming output arrives through callbacks or session logs, not the same result object."
        },
        rateLimit: {
          from: "Plan-based concurrent sandbox caps and sandbox timeouts. Long runs are killed at the timeout unless explicitly extended.",
          to: "Organization-level concurrent sandbox quotas and creation rate limits. Auto-stop intervals terminate idle sandboxes; snapshot creation and volume operations have separate limits."
        },
        bestFit: {
          from: "Data-analysis and code-interpreter agents that want fast, short-lived sandboxes with simple Python helpers.",
          to: "Teams that need longer-lived environments, declarative toolchain images, persistent volumes, preview URLs, and polyglot SDK coverage."
        }
      },
      whySwitch: [
        "Declarative images and snapshots version complex toolchains as artifacts instead of rebuilding E2B Dockerfile templates on each deploy.",
        "Persistent volumes and preview links support web-app and long-running coding agents, not only one-shot code execution.",
        "SDKs for Python, TypeScript, Go, and Ruby reduce the need for custom wrappers in polyglot agent fleets."
      ],
      whereWorse: [
        "There is no code-interpreter helper layer. Rendering rich results, parsing artifacts, and streaming partial output are application code you now own.",
        "Template, snapshot, and lifecycle semantics differ, so cold-start tuning must be redone and existing E2B template IDs are not portable.",
        "Costs scale with allocated vCPU and memory. Agents that forget to stop or auto-stop sandboxes can spend more than they did on short-lived E2B runs."
      ],
      breakingChanges: [
        "Auth and endpoint change: E2B_API_KEY against api.e2b.dev becomes DAYTONA_API_KEY plus DAYTONA_API_URL, and often DAYTONA_TARGET, pointing at your Daytona deployment.",
        "Template contract changes from E2B Dockerfile templates to Daytona declarative images or snapshots. Sandbox.create(\"template\") becomes a typed CreateSandboxParams call or snapshot reference.",
        "Filesystem calls change: sandbox.files.write, read, and list become Daytona fs upload and download operations with different path and encoding conventions.",
        "Process calls change: sandbox.commands.run(cmd) returning stdout, stderr, and exitCode becomes process.executeCommand or session-based execution with streaming callbacks and its own result fields.",
        "Lifecycle changes: E2B’s per-creation timeout maps to Daytona auto-stop intervals plus explicit sandbox.stop(), so keepalive and cleanup logic must be rewritten."
      ],
      envVars: [
        { from: "E2B_API_KEY", to: "DAYTONA_API_KEY", note: "API key for your Daytona organization." },
        { from: "E2B_TEMPLATE", to: "DAYTONA_SNAPSHOT", note: "Replace template names with Daytona snapshot or image identifiers; names are not portable." },
        { from: "E2B_DOMAIN", to: "DAYTONA_API_URL", note: "Base URL of the Daytona API, including the target region path if self-hosted." }
      ],
      steps: [
        {
          title: "Inventory sandboxes, templates, and lifecycle assumptions",
          detail: "For every E2B sandbox use, record the template, packages installed at runtime, expected lifetime, filesystem outputs, and how results are collected. Flag anything that relies on code-interpreter helpers."
        },
        {
          title: "Build Daytona snapshots for each template",
          detail: "Recreate each E2B template as a declarative Daytona image and snapshot it, or define a build step that runs on first boot. Verify language versions, environment variables, and working directories inside the new sandbox."
        },
        {
          title: "Rewrite creation, filesystem, and process calls",
          detail: "Replace Sandbox.create with daytona.create, swap file helpers, and convert commands.run to executeCommand or a session. Wrap these calls in an internal SandboxClient interface so the agent layer does not depend on either vendor SDK."
        },
        {
          title: "Recreate streaming and artifact handling",
          detail: "Capture stdout and stderr chunks from Daytona callbacks, persist uploads and downloads with explicit paths, and expose preview links only for ports the agent intentionally opens."
        },
        {
          title: "Tune auto-stop, warm pools, and quotas",
          detail: "Set auto-stop intervals that match real agent pauses, stop sandboxes in finally blocks, and measure cold-start time. Pre-warm only enough sandboxes to stay within organization concurrency quotas."
        },
        {
          title: "Run parallel task samples and cut over",
          detail: "Execute a set of data-analysis and file-editing tasks on both providers. Compare pass rate, cold-start latency, p95 runtime, and cost per task; then migrate traffic by task type and remove E2B_API_KEY."
        }
      ],
      rollback: "Keep E2B templates and a feature flag active while Daytona handles a small share of tasks. On rollback, route new sandboxes back to E2B, stop Daytona sandboxes explicitly, and copy any user-visible artifacts out of Daytona volumes first."
    },
    /* ── Voice & Comms ──────────────────────────────────────────────── */
    {
      id: "vapi-to-retell",
      from: "vapi",
      to: "retell",
      category: "voice",
      interfaceType: "API",
      migrationEffort: "Medium",
      estimate: "2–4 hours",
      pricingDiff: "Both charge per voice minute with pass-through model and telephony fees, but plan bundles and add-ons differ; re-price using your real average call duration and LLM mix.",
      rateLimitDiff: "Concurrent-call capacity is plan-bound on both sides; Retell’s per-agent and phone-number concurrency settings must be raised before peak-hour cutover.",
      keyTradeoff: "Agent-centric resources and a cleaner event model, but assistants become agents, squads need redesign, and every webhook parser changes.",
      compare: {
        pricing: {
          from: "Per-minute platform fee plus pass-through LLM, TTS, and telephony charges. Higher tiers bundle minutes and add features such as squads and testing tools.",
          to: "Per-minute voice pricing with bundled-minute tiers and pass-through model and telephony costs. Plans scale mainly with concurrency and included minutes per agent."
        },
        support: {
          from: "REST API and SDKs for assistants, phone numbers, calls, squads, and tools, plus webhooks for call lifecycle and tool invocation. A dashboard manages prompts and providers.",
          to: "REST API and SDKs for agents, phone numbers, calls, and tools, plus webhooks for call lifecycle events. Agents bundle prompt, voice, LLM, and tools as one deployable resource."
        },
        payload: {
          from: "Assistant objects bundle model, voice, transcriber, first message, and tools. Webhook events use message.type and carry call and artifact objects; tool calls are nested in the event payload.",
          to: "Agent objects bundle response engine, voice, language, and tools. Webhook events use event names such as call_started, call_ended, and call_analyzed, with call and transcript objects."
        },
        rateLimit: {
          from: "Concurrent calls are capped by plan, and management API calls have separate request limits from live call traffic.",
          to: "Concurrency is allocated at the plan and agent level, while management API requests are rate-limited separately. Burst provisioning of numbers or agents should be queued."
        },
        bestFit: {
          from: "Teams that want a broad voice-AI workspace with squads, built-in testing, and many model integrations behind one assistant object.",
          to: "Teams that want a focused agent-per-use-case API with explicit concurrency allocation and a compact webhook lifecycle."
        }
      },
      whySwitch: [
        "The agent abstraction bundles prompt, voice, model, and tools into one versioned resource that maps cleanly to a single agent use case.",
        "A small set of lifecycle events (call_started, call_ended, call_analyzed) is easier to queue and make idempotent than deeply nested live-call payloads.",
        "Per-agent concurrency and phone-number binding make multi-tenant capacity planning explicit instead of plan-wide guesswork."
      ],
      whereWorse: [
        "Vapi Squads-style multi-agent handoffs and some workflow features have no one-to-one counterpart; you compose them from separate agents and transfer logic.",
        "Voice and transcriber catalogs differ. Voice IDs, pronunciation behavior, and latency profiles must be re-auditioned, not copied.",
        "Prompts and tool descriptions tuned to Vapi’s function schema need validation against Retell’s tool format; subtle wording changes can shift when the agent calls a tool."
      ],
      breakingChanges: [
        "Resource IDs change: assistantId becomes agentId, and create/update payloads regroup model, voice, transcriber, and firstMessage into Retell’s agent configuration.",
        "Webhook payloads change from Vapi’s message.type events with nested call and artifact objects to Retell event names with its own call and transcript structure.",
        "Tool definitions use a different schema and webhook configuration. Existing function handlers need an adapter and a fresh end-to-end tool-call test.",
        "Squad and transfer logic is not portable. Agent handoffs must be rebuilt using separate Retell agents, transfer rules, and bound phone numbers.",
        "Voice IDs and some provider-specific settings are invalid on Retell and must be replaced before any test call will start."
      ],
      envVars: [
        { from: "VAPI_API_KEY", to: "RETELL_API_KEY", note: "Bearer key for creating agents, calls, and phone-number bindings." },
        { from: "VAPI_ASSISTANT_ID", to: "RETELL_AGENT_ID", note: "One agent ID per use case; update database rows and feature flags." },
        { from: "VAPI_PHONE_NUMBER_ID", to: "RETELL_PHONE_NUMBER", note: "Retell binds by E.164 number plus agent ID, not by Vapi’s phone-number resource ID." }
      ],
      steps: [
        {
          title: "Inventory assistants, numbers, tools, and webhook consumers",
          detail: "List every assistant with its prompt, model, voice, tools, attached numbers, and downstream systems that react to calls. Flag any assistant that relies on squads, transfers, or Vapi-only provider settings."
        },
        {
          title: "Recreate providers and agents in Retell",
          detail: "Create agents with equivalent prompts, select new voices and transcriber settings, and run scripted listening tests on brand names, numbers, and barge-in. Confirm agent-level concurrency and bind test numbers."
        },
        {
          title: "Bridge tool calls through one adapter endpoint",
          detail: "Expose a single webhook endpoint that translates Retell tool invocations into your existing handlers. Verify Retell’s request signing, return a fast 2xx with the tool result, and add timeouts so slow tools do not stall the call."
        },
        {
          title: "Rebuild call triggering and webhook processing",
          detail: "Swap assistantId for agentId when creating outbound calls, and replace the Vapi event parser with handlers for Retell’s event names. Deduplicate on call ID plus event type before writing transcripts or triggering follow-up actions."
        },
        {
          title: "Run parallel test calls and compare quality",
          detail: "Run a suite covering booking, FAQ, tool invocation, voicemail, and transfer scenarios on both platforms. Compare task success, p50 response latency, interruption handling, transcript accuracy, and cost per call."
        },
        {
          title: "Canary one number, then migrate traffic",
          detail: "Route one low-risk phone number or 10% of outbound calls to Retell, watch error rates and tool latency for 24–48 hours, then move remaining numbers and remove VAPI_* variables after the rollback window."
        }
      ],
      rollback: "Keep Vapi assistants and numbers active during the canary window. On rollback, repoint the affected numbers and outbound dialer to Vapi; calls already in Retell stay there for transcript retrieval."
    },
    {
      id: "twilio-to-telnyx",
      from: "twilio",
      to: "telnyx",
      category: "voice",
      interfaceType: "API",
      migrationEffort: "High",
      estimate: "2–5 days",
      pricingDiff: "Telnyx list prices for messages, minutes, and numbers are often lower, but savings are partly consumed by porting time and fresh 10DLC brand and campaign registration.",
      rateLimitDiff: "Both enforce per-number messaging throughput; Telnyx applies profile-level limits and Call Control command limits, so queues and backoff move into your code.",
      keyTradeoff: "Lower list prices and JSON-first APIs, but TwiML voice apps must become Call Control state machines and every number must be ported or re-registered.",
      compare: {
        pricing: {
          from: "Per-segment messaging, per-minute voice, and monthly number fees, plus carrier surcharges and A2P 10DLC brand and campaign fees billed separately.",
          to: "Per-message, per-minute, and number fees with lower list prices for many routes. 10DLC registration, carrier fees, and porting are still required, so net savings depend on your traffic mix."
        },
        support: {
          from: "REST APIs for Messaging, Voice, and Numbers, TwiML markup, SDKs in many languages, a CLI, and serverless Functions and Studio flows.",
          to: "REST APIs for Messaging, Call Control, Numbers, and SIP with official SDKs and webhooks. There is no TwiML layer and CLI tooling is thinner, so most workflows are API-first."
        },
        payload: {
          from: "Messaging accepts form-encoded To, From, Body, and MessagingServiceSid and returns SM… SIDs. Voice returns TwiML XML that Twilio executes on the call.",
          to: "Messaging accepts JSON with to, from, text, and messaging_profile_id and returns Telnyx message IDs. Call Control sends JSON commands to a call_control_id and receives webhook events for every state change."
        },
        rateLimit: {
          from: "Messaging throughput is managed per number or Messaging Service with built-in queues; API requests have separate rate limits and 429 responses with retry guidance.",
          to: "Throughput is governed by the messaging profile and number, while Call Control commands are limited per connection and call. Command bursts need throttling, and webhooks must acknowledge quickly."
        },
        bestFit: {
          from: "Teams that value the broadest CPaaS ecosystem, TwiML simplicity, and managed messaging queues with extensive documentation.",
          to: "Cost-sensitive or scaling teams that want JSON APIs for messaging and programmable voice with direct carrier economics and will own more call state."
        }
      },
      whySwitch: [
        "Telnyx list prices for long codes, voice minutes, and numbers are frequently lower, and SIP connections can attach directly to your own infrastructure.",
        "JSON request and response payloads fit code-first agents better than XML TwiML documents and form-encoded messaging calls.",
        "Messaging profiles, SIP connections, and Call Control objects map cleanly to infrastructure-as-code for high-volume deployments."
      ],
      whereWorse: [
        "TwiML is gone. IVRs built from Gather, Say, and Dial verbs must be rebuilt as explicit state machines driven by Call Control webhooks.",
        "Number porting takes days and needs accurate account records; 10DLC brand and campaign registration must be resubmitted through Telnyx before high-volume US messaging is approved.",
        "The ecosystem is smaller: fewer plug-and-play integrations, fewer community answers, and more operational ownership of edge cases."
      ],
      breakingChanges: [
        "Messaging moves from form-encoded Basic Auth requests at api.twilio.com/2010-04-01/Accounts/{sid}/Messages.json to JSON Bearer requests at api.telnyx.com/v2/messages.",
        "Field names change: To, From, Body, and MessagingServiceSid become to, from, text, and messaging_profile_id. Message SIDs (SM…) are replaced by Telnyx message IDs.",
        "Status callbacks switch from form-encoded Twilio parameters to JSON webhooks. Verify Telnyx’s Ed25519 signature and timestamp headers instead of Twilio’s X-Twilio-Signature.",
        "Voice responses can no longer return TwiML XML. Call Control commands (answer, speak, gather, transfer, bridge) are sent as JSON to a call_control_id, and webhooks drive the next state.",
        "Phone numbers and 10DLC registrations are not portable. Numbers must be bought on Telnyx or ported, then bound to a messaging profile or SIP connection; Twilio campaign IDs do not carry over.",
        "Delivery and error semantics change: Telnyx message status events and error codes replace Twilio’s status values and numeric error codes, so analytics and retry rules need remapping."
      ],
      envVars: [
        { from: "TWILIO_AUTH_TOKEN", to: "TELNYX_API_KEY", note: "Bearer token for all Telnyx APIs. Revoke after the last Twilio number is released." },
        { from: "TWILIO_MESSAGING_SERVICE_SID", to: "TELNYX_MESSAGING_PROFILE_ID", note: "Messaging profiles carry number throughput and webhook settings." },
        { from: "TWILIO_PHONE_NUMBER", to: "TELNYX_PHONE_NUMBER", note: "E.164 number that is either new for canary or ported from Twilio." },
        { from: "TWILIO_ACCOUNT_SID", to: "—", note: "Removed. Telnyx does not scope requests by an account SID; the API key identifies the organization." }
      ],
      steps: [
        {
          title: "Inventory numbers, messaging flows, and voice state machines",
          detail: "List every phone number, its messaging use, 10DLC campaign, webhook endpoint, and voice flow. Draw each TwiML flow as states and transitions; those states become Call Control webhook handlers."
        },
        {
          title: "Start 10DLC registration and porting early",
          detail: "Submit brand and campaign registration through Telnyx on day one and order new Telnyx numbers for canary testing. Begin porting only after canary passes, because porting disrupts the old number."
        },
        {
          title: "Rewrite messaging sends and delivery handlers",
          detail: "Replace form-encoded Basic Auth calls with JSON Bearer requests, map fields to to, from, text, and messaging_profile_id, and rebuild status webhook handling with Telnyx signature verification and provider message ID deduplication."
        },
        {
          title: "Rebuild voice flows on Call Control",
          detail: "Create a Call Control application, bind a canary number, and implement handlers that answer the call, speak or gather input, and transfer or bridge using call_control_id and leg_id. Persist the state machine so retried webhooks are idempotent."
        },
        {
          title: "Load-test messaging profiles and command bursts",
          detail: "Send a controlled batch through the messaging profile and measure throughput, queueing, and delivery latency. Exercise concurrent Call Control commands per call to find rate limits before real traffic."
        },
        {
          title: "Cut over by number and release Twilio resources",
          detail: "Move canary numbers first, then port remaining numbers in batches. Once ported numbers pass delivery and call-quality checks for 72 hours, delete Twilio webhook URLs, release old numbers, and remove TWILIO_* secrets."
        }
      ],
      rollback: "Before porting, rollback is a routing flag per number back to Twilio. After a number ports, Telnyx owns it, so keep porting batched and never port more than a tested slice at once; for voice, keep Twilio credentials until every ported number has completed a full production day."
    },
    {
      id: "elevenlabs-to-cartesia",
      from: "elevenlabs",
      to: "cartesia",
      category: "voice",
      interfaceType: "API",
      migrationEffort: "Medium",
      estimate: "2–4 hours",
      pricingDiff: "Both meter TTS by characters or credits, but Cartesia’s plan bundles and model tiers price streaming differently; re-estimate from characters per agent turn and voice model choice.",
      rateLimitDiff: "Character quotas and concurrency caps exist on both platforms; Cartesia’s concurrency varies by plan and requests have per-input character limits, so chunking and 429 backoff are mandatory.",
      keyTradeoff: "Lower streaming latency and precise word timings, but voice IDs, request payloads, audio format objects, and WebSocket messages all change.",
      compare: {
        pricing: {
          from: "Subscription tiers with monthly character credits. Multilingual models, voice design, and higher concurrency live on higher tiers; extra usage is billed per 1,000 characters.",
          to: "Tiered plans that bundle monthly credits and concurrency. Credit consumption depends on the selected model, and streaming requests draw from the same usage meter as non-streaming calls."
        },
        support: {
          from: "REST and WebSocket APIs with official SDKs. Covers TTS, voice cloning, voice design, speech-to-text, and conversational agents behind the xi-api-key header.",
          to: "REST and WebSocket APIs with official SDKs for TTS bytes, server-sent events, and socket streaming, plus a voice library. Uses X-API-Key and a Cartesia-Version header; no first-party CLI."
        },
        payload: {
          from: "POST /v1/text-to-speech/{voice_id} with text, model_id, and voice_settings; audio returns as MP3, PCM, or other output formats. WebSockets stream text chunks and return audio with alignment.",
          to: "POST /tts/bytes or /tts/sse with transcript, model_id, voice.id, language, and an output_format object (container, encoding, sample_rate). Sockets use context_id continuations and return word-level timestamps."
        },
        rateLimit: {
          from: "Monthly character allowance plus plan concurrency. Bursts beyond concurrency are rejected and need backoff.",
          to: "Plan-level concurrency and credit limits. Individual TTS requests cap input characters, so long agent replies must be split into sentences or streamed over WebSocket contexts."
        },
        bestFit: {
          from: "Products that need expressive multilingual voices, cloning or voice design, and additional audio tools beyond text-to-speech.",
          to: "Real-time voice agents that prioritize time-to-first-audio, clean streaming controls, and word-level timing for interruption handling."
        }
      },
      whySwitch: [
        "Cartesia’s streaming models are tuned for low time-to-first-audio, directly reducing dead air at the start of each agent turn.",
        "Word-level timestamps and context IDs make barge-in and transcript synchronization deterministic.",
        "Usage-tier pricing with streaming on the standard meter can lower cost per character for short, high-volume agent utterances."
      ],
      whereWorse: [
        "Voices and cloned voices do not transfer by ID. Re-select from Cartesia’s library or run its cloning process, then re-audition prompts for tone and pacing.",
        "ElevenLabs’ wider audio suite (voice design, dubbing, sound effects, and hosted conversational agents) is not matched feature for feature in one dashboard.",
        "Pronunciation of brand names, numbers, and acronyms will change; rebuild lexicons or spelling overrides and rerun audio QA on real scripts."
      ],
      breakingChanges: [
        "Auth and base URL change: xi-api-key at api.elevenlabs.io becomes X-API-Key plus a Cartesia-Version header at api.cartesia.ai.",
        "TTS request changes: POST /v1/text-to-speech/{voice_id} with text and voice_settings becomes POST /tts/bytes or /tts/sse with transcript, model_id, voice: { mode: \"id\", id }, language, and output_format.",
        "Output format strings such as mp3_44100_128 become an output_format object with container, encoding, and sample_rate; update decoder and streaming player settings.",
        "Voice IDs are invalid on Cartesia. Persist a voice mapping table and remove ElevenLabs IDs from prompts, configs, and database rows.",
        "WebSocket streaming protocol changes: ElevenLabs message shapes and flush behavior are replaced by Cartesia context_id continuations and different end-of-stream semantics, so the socket client must be rewritten.",
        "Per-request transcript length limits require client-side chunking that did not exist in the old integration."
      ],
      envVars: [
        { from: "ELEVENLABS_API_KEY", to: "CARTESIA_API_KEY", note: "Sent as X-API-Key." },
        { from: "ELEVENLABS_VOICE_ID", to: "CARTESIA_VOICE_ID", note: "New library voice ID; do not reuse the old identifier." },
        { from: "—", to: "CARTESIA_VERSION", note: "Required API version header. Pin it and review before bumping." }
      ],
      steps: [
        {
          title: "Inventory every voice, model setting, and audio output format",
          detail: "List each ElevenLabs voice ID, model, stability or style settings, output format, and stream transport used by agents. Note which features (cloning, multilingual, sound effects) actually ship in production."
        },
        {
          title: "Audition replacement voices with real agent scripts",
          detail: "Shortlist Cartesia voices for each persona and run the same prompts used in production, including numbers, brand names, and interruptions. Choose a primary and fallback voice, then store the new IDs in config."
        },
        {
          title: "Rewrite the TTS client and audio decoding",
          detail: "Swap auth headers, endpoint path, and body fields. Translate speed and volume settings into Cartesia request options, and update output_format objects and decoders to match what your media pipeline expects."
        },
        {
          title: "Chunk long text and rebuild WebSocket streaming",
          detail: "Split agent replies into sentence-sized transcripts under the per-request limit, or stream via WebSocket with a stable context_id. Handle continuation, cancel, and flush messages so barge-in stops audio promptly."
        },
        {
          title: "Run latency and pronunciation QA on real networks",
          detail: "Measure time-to-first-audio, total synthesis time, and interruption recovery on production-like networks. Score pronunciation and naturalness against the old voice, and tune speed or spelling overrides where needed."
        },
        {
          title: "Canary by agent, then retire ElevenLabs IDs",
          detail: "Route a small percentage of low-risk utterances or one agent persona to Cartesia and compare latency, error rate, and cost per 1,000 characters. Then move all traffic and remove ELEVENLABS_* variables and old voice IDs."
        }
      ],
      rollback: "Keep the ElevenLabs voice IDs and API key in the secret store while a per-agent flag selects the TTS provider. On rollback, flip the flag back, resume old voice mappings, and discard any cached Cartesia audio for active conversations."
    }
  ];

  return { categories, tools, pairs };
})();
