import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { fmtWon, incomeSeries, type CareerRecord } from "@/lib/career";

export function IncomeChart({ records }: { records: CareerRecord[] }) {
  const data = incomeSeries(records);
  if (!data.length) return <p className="text-sm text-muted-foreground">등록된 소득이 없습니다.</p>;
  return (
    <div className="h-64 min-w-0" role="img" aria-label="연도별 연봉 및 총소득">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 18, left: 4, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="var(--border)" />
          <XAxis dataKey="year" tick={{ fill: "var(--muted-foreground)" }} />
          <YAxis
            width={60}
            tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
            tickFormatter={(value) => `${value / 10000}만`}
          />
          <Tooltip
            formatter={(value) => fmtWon(Number(value))}
            contentStyle={{
              background: "var(--card)",
              color: "var(--card-foreground)",
              borderColor: "var(--border)",
            }}
          />
          <Legend />
          <Line
            dataKey="salary"
            name="연봉"
            stroke="var(--primary)"
            strokeWidth={2}
            dot={{ r: 4 }}
          />
          <Line
            dataKey="total"
            name="총소득"
            stroke="var(--chart-2)"
            strokeDasharray="5 3"
            strokeWidth={2}
            dot={{ r: 4 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
