import {
  getAcquisitionData, getEngagementData, getConversionData,
  getChannelConversionData, getTopPagesData, getFunnelData,
} from "@/lib/queries";
import {
  getMockEngagement, getMockAcquisition, getMockConversions, getMockConversionsPrev,
  getMockChannelConversion, getMockTopPages, getMockFunnel, getMockFunnelPrev,
} from "@/lib/mock-data";
import AcquisitionTable    from "@/components/dashboard/AcquisitionTable";
import EngagementChart     from "@/components/dashboard/EngagementChart";
import MetricCard          from "@/components/dashboard/MetricCard";
import ConversionRateTable from "@/components/dashboard/ConversionRateTable";
import TopPagesTable       from "@/components/dashboard/TopPagesTable";
import FunnelChart         from "@/components/dashboard/FunnelChart";
import DateRangeFilter     from "@/components/ui/DateRangeFilter";
import { Clock, FlaskConical, Settings } from "lucide-react";

export const dynamic = "force-dynamic";

const REQUIRED_ENV = ["BQ_PROJECT_ID", "BQ_DATASET_ID", "GCP_CLIENT_EMAIL", "GCP_PRIVATE_KEY"] as const;
const VALID_DAYS = [7, 30, 90] as const;
type ValidDays = (typeof VALID_DAYS)[number];

function parseDays(raw: string | string[] | undefined): ValidDays {
  const n = Number(Array.isArray(raw) ? raw[0] : raw);
  return (VALID_DAYS as readonly number[]).includes(n) ? (n as ValidDays) : 30;
}

function NotConfigured() {
  return (
    <main className="min-h-screen bg-gray-50 flex items-center justify-center p-8">
      <div className="max-w-md w-full rounded-xl border border-gray-200 bg-white p-8 text-center">
        <span className="inline-flex rounded-lg bg-amber-50 p-3 mb-4">
          <Settings className="w-6 h-6 text-amber-600" />
        </span>
        <h1 className="text-lg font-semibold text-gray-900 mb-1">Credenciais não configuradas</h1>
        <p className="text-sm text-gray-500 mb-6">
          Copie o arquivo <code className="bg-gray-100 px-1 rounded">.env.local.example</code> para{" "}
          <code className="bg-gray-100 px-1 rounded">.env.local</code> e preencha as variáveis do BigQuery.
        </p>
        <div className="text-left rounded-lg bg-gray-50 border border-gray-200 p-4 text-xs font-mono text-gray-600 space-y-1">
          {REQUIRED_ENV.map((key) => (
            <div key={key} className={process.env[key] ? "text-green-700" : "text-red-600"}>
              {process.env[key] ? "✓" : "✗"} {key}
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}

function BQError({ message }: { message: string }) {
  const isNotFound = message.toLowerCase().includes("not found");
  return (
    <main className="min-h-screen bg-gray-50 flex items-center justify-center p-8">
      <div className="max-w-md w-full rounded-xl border border-gray-200 bg-white p-8 text-center">
        <span className={`inline-flex rounded-lg p-3 mb-4 ${isNotFound ? "bg-blue-50" : "bg-red-50"}`}>
          <Clock className={`w-6 h-6 ${isNotFound ? "text-blue-600" : "text-red-600"}`} />
        </span>
        <h1 className="text-lg font-semibold text-gray-900 mb-1">
          {isNotFound ? "Dataset ainda não disponível" : "Erro ao conectar ao BigQuery"}
        </h1>
        <p className="text-sm text-gray-500">
          {isNotFound
            ? "A exportação GA4 → BigQuery foi configurada hoje. O primeiro conjunto de dados chega amanhã cedo após a exportação diária do Google."
            : "Verifique as credenciais e permissões da Service Account."}
        </p>
        {!isNotFound && (
          <p className="mt-3 text-xs font-mono bg-gray-50 border border-gray-200 rounded p-3 text-left text-red-700 break-all">
            {message}
          </p>
        )}
      </div>
    </main>
  );
}

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const days = parseDays(params.days);
  const prevStartDays = days * 2;
  const prevEndDays = days + 1;

  const useMock = process.env.USE_MOCK_DATA === "true";

  let acquisitionData, engagementData, conversionData,
      channelConversionData, topPagesData, funnelData,
      funnelPrevData, conversionsPrevData;

  if (useMock) {
    acquisitionData       = getMockAcquisition(days);
    engagementData        = getMockEngagement(days);
    conversionData        = getMockConversions(days);
    channelConversionData = getMockChannelConversion(days);
    topPagesData          = getMockTopPages(days);
    funnelData            = getMockFunnel(days);
    funnelPrevData        = getMockFunnelPrev(days);
    conversionsPrevData   = getMockConversionsPrev(days);
  } else {
    const isConfigured = REQUIRED_ENV.every((key) => !!process.env[key]);
    if (!isConfigured) return <NotConfigured />;

    try {
      [
        acquisitionData, engagementData, conversionData,
        channelConversionData, topPagesData, funnelData,
        funnelPrevData, conversionsPrevData,
      ] = await Promise.all([
        getAcquisitionData(days, 0),
        getEngagementData(days, 0),
        getConversionData(days, 0),
        getChannelConversionData(days, 0),
        getTopPagesData(days, 0),
        getFunnelData(days, 0),
        getFunnelData(prevStartDays, prevEndDays),
        getConversionData(prevStartDays, prevEndDays),
      ]);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      return <BQError message={message} />;
    }
  }

  return (
    <main className="min-h-screen bg-gray-50">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 space-y-8">

        <header className="border-b border-gray-200 pb-6 flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">GA4 Dashboard</h1>
            <p className="mt-1 text-sm text-gray-500">
              Dados dos últimos {days} dias · atualizado diariamente via BigQuery
            </p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            {useMock && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-violet-50 border border-violet-200 px-3 py-1 text-xs font-medium text-violet-700">
                <FlaskConical className="w-3.5 h-3.5" />
                Dados de demonstração
              </span>
            )}
            <DateRangeFilter current={days} />
          </div>
        </header>

        <FunnelChart data={funnelData!} prevData={funnelPrevData} days={days} />

        <MetricCard data={conversionData!} prevData={conversionsPrevData} days={days} />

        <EngagementChart data={engagementData!} />

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <ConversionRateTable data={channelConversionData!} />
          <AcquisitionTable    data={acquisitionData!} />
        </div>

        <TopPagesTable data={topPagesData!} />

      </div>
    </main>
  );
}
