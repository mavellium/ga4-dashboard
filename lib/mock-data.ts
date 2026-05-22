import type {
  AcquisitionRow, EngagementRow, ConversionRow,
  ChannelConversionRow, TopPageRow, FunnelRow,
} from "./utils";

// Baseline values calibrated for 30 days. All getMockXxx(days) functions
// scale proportionally so switching the date filter feels realistic.
const BASE_DAYS = 30;

function scale(value: number, days: number, prevFactor = 1): number {
  return Math.round(value * (days / BASE_DAYS) * prevFactor);
}

// ─── Engagement ──────────────────────────────────────────────────────────────

function generateEngagementForRange(days: number, offsetDays = 0): EngagementRow[] {
  const rows: EngagementRow[] = [];
  const today = new Date(2026, 4, 21);

  for (let i = days - 1 + offsetDays; i >= offsetDays; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);

    const dayOfWeek = d.getDay();
    const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;

    const base = isWeekend ? 280 : 520;
    const jitter = Math.round((Math.random() - 0.5) * 120);
    const pageviews = base + jitter;
    const unique_visitors = Math.round(pageviews * (0.62 + Math.random() * 0.08));

    const year  = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const day   = String(d.getDate()).padStart(2, "0");

    rows.push({ date: `${year}-${month}-${day}`, pageviews, unique_visitors });
  }
  return rows;
}

export function getMockEngagement(days: number): EngagementRow[] {
  return generateEngagementForRange(days);
}

// ─── Acquisition ─────────────────────────────────────────────────────────────

const BASE_ACQUISITION: AcquisitionRow[] = [
  { source_medium: "google / organic",     sessions: 3840, new_users: 3105 },
  { source_medium: "instagram / social",   sessions: 1620, new_users: 1480 },
  { source_medium: "google / cpc",         sessions:  980, new_users:  910 },
  { source_medium: "(direct) / (none)",    sessions:  740, new_users:  390 },
  { source_medium: "facebook / social",    sessions:  510, new_users:  470 },
  { source_medium: "email / newsletter",   sessions:  320, new_users:   85 },
  { source_medium: "linkedin / social",    sessions:  210, new_users:  195 },
  { source_medium: "youtube / social",     sessions:  180, new_users:  162 },
  { source_medium: "bing / organic",       sessions:   95, new_users:   88 },
  { source_medium: "whatsapp / referral",  sessions:   72, new_users:   61 },
];

export function getMockAcquisition(days: number): AcquisitionRow[] {
  return BASE_ACQUISITION.map((r) => ({
    source_medium: r.source_medium,
    sessions:   scale(r.sessions,   days),
    new_users:  scale(r.new_users,  days),
  }));
}

// ─── Conversions ─────────────────────────────────────────────────────────────

const BASE_CONVERSIONS: ConversionRow[] = [
  { event_name: "generate_lead",   total_conversions: 143 },
  { event_name: "whatsapp_click",  total_conversions:  89 },
  { event_name: "sign_up",         total_conversions:  61 },
  { event_name: "contact",         total_conversions:  34 },
  { event_name: "purchase",        total_conversions:  18 },
];

// Previous period has ~82% of current period numbers (simulates growth trend)
const PREV_FACTOR = 0.82;

export function getMockConversions(days: number): ConversionRow[] {
  return BASE_CONVERSIONS.map((r) => ({
    event_name: r.event_name,
    total_conversions: scale(r.total_conversions, days),
  }));
}

export function getMockConversionsPrev(days: number): ConversionRow[] {
  return BASE_CONVERSIONS.map((r) => ({
    event_name: r.event_name,
    total_conversions: scale(r.total_conversions, days, PREV_FACTOR),
  }));
}

// ─── Channel Conversion ───────────────────────────────────────────────────────

// Email converte 7.5% apesar de baixo volume — insight real e comum
const BASE_CHANNEL: ChannelConversionRow[] = [
  { source_medium: "google / organic",   sessions: 3840, conversions:  89, conversion_rate: 2.3 },
  { source_medium: "instagram / social", sessions: 1620, conversions:  31, conversion_rate: 1.9 },
  { source_medium: "google / cpc",       sessions:  980, conversions:  28, conversion_rate: 2.9 },
  { source_medium: "(direct) / (none)",  sessions:  740, conversions:  19, conversion_rate: 2.6 },
  { source_medium: "email / newsletter", sessions:  320, conversions:  24, conversion_rate: 7.5 },
  { source_medium: "facebook / social",  sessions:  510, conversions:   8, conversion_rate: 1.6 },
  { source_medium: "linkedin / social",  sessions:  210, conversions:   6, conversion_rate: 2.9 },
];

export function getMockChannelConversion(days: number): ChannelConversionRow[] {
  return BASE_CHANNEL.map((r) => ({
    source_medium: r.source_medium,
    sessions:        scale(r.sessions,    days),
    conversions:     scale(r.conversions, days),
    conversion_rate: r.conversion_rate, // taxa não muda com o período
  }));
}

// ─── Top Pages ────────────────────────────────────────────────────────────────

const BASE_TOP_PAGES: TopPageRow[] = [
  { page_path: "/",                     pageviews: 4210, unique_visitors: 3820 },
  { page_path: "/servicos",             pageviews: 1840, unique_visitors: 1650 },
  { page_path: "/sobre",                pageviews:  920, unique_visitors:  870 },
  { page_path: "/contato",              pageviews:  760, unique_visitors:  710 },
  { page_path: "/blog",                 pageviews:  650, unique_visitors:  590 },
  { page_path: "/blog/caso-de-uso-1",   pageviews:  480, unique_visitors:  460 },
  { page_path: "/precos",               pageviews:  390, unique_visitors:  375 },
  { page_path: "/blog/como-comecar",    pageviews:  310, unique_visitors:  295 },
];

export function getMockTopPages(days: number): TopPageRow[] {
  return BASE_TOP_PAGES.map((r) => ({
    page_path:       r.page_path,
    pageviews:       scale(r.pageviews,       days),
    unique_visitors: scale(r.unique_visitors, days),
  }));
}

// ─── Funnel ───────────────────────────────────────────────────────────────────

const BASE_FUNNEL: FunnelRow[] = [
  { stage: "Visitantes",  count: 8567 },
  { stage: "Engajados",   count: 4821 },
  { stage: "Convertidos", count:  143 },
];

export function getMockFunnel(days: number): FunnelRow[] {
  return BASE_FUNNEL.map((r) => ({
    stage: r.stage,
    count: scale(r.count, days),
  }));
}

export function getMockFunnelPrev(days: number): FunnelRow[] {
  return BASE_FUNNEL.map((r) => ({
    stage: r.stage,
    count: scale(r.count, days, PREV_FACTOR),
  }));
}
