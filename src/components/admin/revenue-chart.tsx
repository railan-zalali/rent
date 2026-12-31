"use client";

import * as React from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { BarChart3 } from "lucide-react";
import { formatRupiah } from "@/lib/format";
import { cn } from "@/lib/cn";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, EmptyState } from "@/components/ui";
import type { RevenueChartPoint } from "@/app/admin/_lib/admin-data";

export interface RevenueChartProps {
  data: readonly RevenueChartPoint[];
  isOfflinePlaceholder?: boolean;
  title?: string;
  description?: string;
  className?: string;
}

type ChartMode = "financial" | "volume";

function formatCompactRupiah(value: number): string {
  if (value === 0) return "Rp 0";
  if (Math.abs(value) >= 1_000_000) {
    return `Rp ${(value / 1_000_000).toFixed(1)} jt`;
  }
  if (Math.abs(value) >= 1_000) {
    return `Rp ${Math.round(value / 1_000)} rb`;
  }
  return formatRupiah(value);
}

export function RevenueChart({
  data,
  isOfflinePlaceholder = false,
  title = "Tren 7 Hari — Pendapatan Sewa vs Dana Deposit",
  description = "Pendapatan sewa selalu dipisahkan dari dana jaminan (deposit) sesuai aturan akuntansi operasional.",
  className,
}: RevenueChartProps) {
  const [mode, setMode] = React.useState<ChartMode>("financial");

  const hasNonZeroData = React.useMemo(
    () =>
      data.some(
        (point) =>
          point.rentalRevenue > 0 || point.depositAmount > 0 || point.bookingCount > 0,
      ),
    [data],
  );

  return (
    <Card className={cn("overflow-hidden", className)}>
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <CardTitle>{title}</CardTitle>
          <CardDescription className="mt-1">{description}</CardDescription>
        </div>
        <div
          role="group"
          aria-label="Pilih metrik grafik"
          className="inline-flex shrink-0 rounded-xl border border-stone-border bg-cream-subtle p-1"
        >
          <button
            type="button"
            onClick={() => setMode("financial")}
            aria-pressed={mode === "financial"}
            className={cn(
              "rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer",
              mode === "financial"
                ? "bg-forest-green text-white shadow-xs"
                : "text-charcoal-muted hover:text-forest-green",
            )}
          >
            Sewa vs Deposit
          </button>
          <button
            type="button"
            onClick={() => setMode("volume")}
            aria-pressed={mode === "volume"}
            className={cn(
              "rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer",
              mode === "volume"
                ? "bg-forest-green text-white shadow-xs"
                : "text-charcoal-muted hover:text-forest-green",
            )}
          >
            Volume Booking
          </button>
        </div>
      </CardHeader>

      <CardContent>
        {!hasNonZeroData ? (
          <EmptyState
            icon={BarChart3}
            title={
              isOfflinePlaceholder
                ? "Grafik Menunggu Koneksi Database"
                : "Belum Ada Transaksi dalam 7 Hari Terakhir"
            }
            description={
              isOfflinePlaceholder
                ? "Mode fallback offline tidak menampilkan angka pendapatan fiktif. Hubungkan PostgreSQL untuk memantau tren pendapatan sewa dan dana deposit secara real-time."
                : "Grafik perbandingan Pendapatan Sewa, Dana Deposit terpisah, dan tren volume booking akan muncul otomatis setelah transaksi masuk."
            }
            className="py-10"
          />
        ) : (
          <div className="h-72 w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              {mode === "financial" ? (
                <BarChart
                  data={[...data]}
                  margin={{ top: 8, right: 12, left: 4, bottom: 4 }}
                  barGap={6}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E6DEC8" vertical={false} />
                  <XAxis
                    dataKey="dateLabel"
                    tick={{ fill: "#525C56", fontSize: 12 }}
                    axisLine={{ stroke: "#DFD4BD" }}
                    tickLine={false}
                  />
                  <YAxis
                    tickFormatter={formatCompactRupiah}
                    tick={{ fill: "#525C56", fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    width={74}
                  />
                  <Tooltip
                    formatter={(value, name) => {
                      const numeric = typeof value === "number" ? value : Number(value ?? 0);
                      const label =
                        name === "rentalRevenue" ? "Pendapatan Sewa" : "Dana Deposit (Terpisah)";
                      return [formatRupiah(Number.isFinite(numeric) ? numeric : 0), label];
                    }}
                    contentStyle={{
                      backgroundColor: "#FFFFFF",
                      borderColor: "#DFD4BD",
                      borderRadius: "12px",
                      fontSize: "12px",
                      color: "#252A27",
                    }}
                  />
                  <Legend
                    formatter={(value) =>
                      value === "rentalRevenue"
                        ? "Pendapatan Sewa"
                        : "Dana Deposit (Terpisah)"
                    }
                    wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }}
                  />
                  <Bar
                    dataKey="rentalRevenue"
                    name="rentalRevenue"
                    fill="#173D32"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={36}
                  />
                  <Bar
                    dataKey="depositAmount"
                    name="depositAmount"
                    fill="#B89F72"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={36}
                  />
                </BarChart>
              ) : (
                <BarChart
                  data={[...data]}
                  margin={{ top: 8, right: 12, left: 0, bottom: 4 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E6DEC8" vertical={false} />
                  <XAxis
                    dataKey="dateLabel"
                    tick={{ fill: "#525C56", fontSize: 12 }}
                    axisLine={{ stroke: "#DFD4BD" }}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fill: "#525C56", fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                    width={36}
                  />
                  <Tooltip
                    formatter={(value) => [`${String(value ?? 0)} booking`, "Jumlah Booking"]}
                    contentStyle={{
                      backgroundColor: "#FFFFFF",
                      borderColor: "#DFD4BD",
                      borderRadius: "12px",
                      fontSize: "12px",
                      color: "#252A27",
                    }}
                  />
                  <Legend
                    formatter={() => "Booking Aktif / Selesai"}
                    wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }}
                  />
                  <Bar
                    dataKey="bookingCount"
                    name="bookingCount"
                    fill="#6C8766"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={40}
                  />
                </BarChart>
              )}
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
