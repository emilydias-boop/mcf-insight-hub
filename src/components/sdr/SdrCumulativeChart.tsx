import { corGrafico } from '@/lib/graficosMcf';
import { useMemo } from "react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts";
import { TrendingUp } from "lucide-react";
import { DailyRow } from "@/hooks/useSdrPerformanceData";

interface SdrCumulativeChartProps {
  dailyRows: DailyRow[];
  isLoading?: boolean;
}

export function SdrCumulativeChart({ dailyRows, isLoading }: SdrCumulativeChartProps) {
  const hasMeta = dailyRows.some((row) => row.metaDiaria != null);
  const chartData = useMemo(() => {
    return dailyRows.map((row) => ({
      date: format(row.date, "dd/MM", { locale: ptBR }),
      acumulado: row.accumulated,
      metaAcumulada: row.metaAccumulated,
    }));
  }, [dailyRows]);

  if (isLoading) {
    return (
      <Card className="bg-card border-border animate-pulse">
        <CardContent className="p-6 h-[300px]" />
      </Card>
    );
  }

  return (
    <Card className="bg-card border-border">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-semibold flex items-center gap-2">
          <TrendingUp className="h-4 w-4 text-primary" />
          Evolução Diária
        </CardTitle>
      </CardHeader>
      <CardContent className="p-4">
        <ResponsiveContainer width="100%" height={250}>
          <LineChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
            <XAxis
              dataKey="date"
              tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 10 }}
              tickLine={false}
              interval="preserveStartEnd"
            />
            <YAxis
              tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 11 }}
              tickLine={false}
              allowDecimals={false}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: "hsl(var(--card))",
                border: "1px solid hsl(var(--border))",
                borderRadius: "8px",
                color: "hsl(var(--foreground))",
              }}
            />
            <Legend wrapperStyle={{ fontSize: "11px" }} />
            <Line
              type="monotone"
              dataKey="acumulado"
              name="Acumulado"
              stroke="hsl(var(--primary))"
              strokeWidth={2}
              dot={false}
            />
            {hasMeta && (
              <Line
                type="monotone"
                dataKey="metaAcumulada"
                name="Meta Acumulada"
                stroke={corGrafico('neutro', 'hsl(var(--destructive))')}
                strokeWidth={2}
                strokeDasharray="6 3"
                dot={false}
              />
            )}
          </LineChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
