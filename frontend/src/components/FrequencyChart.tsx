"use client";

import {
  ResponsiveContainer,
  AreaChart,
  Area,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import type { FFTResult } from "@/types/forensics";

interface FrequencyChartProps {
  fft: FFTResult;
}

export function FrequencyChart({ fft }: FrequencyChartProps) {
  const anomalyPct = fft.frequency_anomaly_score * 100;
  const anomalyBadge =
    anomalyPct >= 62
      ? "border-[#F43F5E]/40 bg-[#F43F5E]/15 text-[#FDA4AF]"
      : anomalyPct >= 42
        ? "border-[#F97316]/40 bg-[#F97316]/15 text-[#FDBA74]"
        : "border-[#10B981]/35 bg-[#10B981]/10 text-[#6EE7B7]";

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-[#1F242D] bg-[#0D0F14] px-4 py-3 text-xs leading-relaxed text-[#8B949E]">
        <strong className="text-[#EAB308]">Plain-English guide: </strong>
        Real camera photos fade smoothly from large shapes (left) to fine grain (right) along the{" "}
        <span className="font-semibold text-[#10B981]">dashed emerald camera reference</span>. If the{" "}
        <span className="font-semibold text-[#EAB308]">gold observed curve</span> deviates sharply or the spectrum map on the right shows symmetric bright dots away from the center, it can signal AI generation or heavy filtering.
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-5">
        {/* Radial Azimuthal Power Chart */}
        <div className="rounded-2xl border border-[#1F242D] bg-[#0D0F14] p-4 lg:col-span-3">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 className="text-sm font-semibold text-[#F3F4F6]">
                Azimuthal Radial Frequency Profile
              </h4>
              <p className="text-xs text-[#8B949E]">
                Observed radial FFT power vs. expected natural camera 1/f<sup>&alpha;</sup> optical decay
              </p>
            </div>
            <span className={`rounded-md border px-2 py-0.5 font-mono text-xs font-semibold ${anomalyBadge}`}>
              Anomaly: {anomalyPct.toFixed(1)}%
            </span>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={fft.radial_profile}
                margin={{ top: 10, right: 12, left: -16, bottom: 4 }}
              >
                <defs>
                  <linearGradient id="fftObservedFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#EAB308" stopOpacity={0.36} />
                    <stop offset="95%" stopColor="#EAB308" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1F242D" />
                <XAxis
                  dataKey="radius_norm"
                  stroke="#8B949E"
                  tick={{ fontSize: 11, fill: "#8B949E" }}
                  tickFormatter={(v) => `${Math.round(Number(v) * 100)}%`}
                />
                <YAxis
                  stroke="#8B949E"
                  tick={{ fontSize: 11, fill: "#8B949E" }}
                  domain={[0, 1]}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#111318",
                    borderColor: "#EAB308",
                    borderRadius: "10px",
                    fontSize: "12px",
                    color: "#F3F4F6",
                  }}
                  labelFormatter={(v) => `Normalized Spatial Frequency: ${Math.round(Number(v) * 100)}%`}
                />
                <Area
                  type="monotone"
                  dataKey="observed_power"
                  name="Observed Image Power"
                  stroke="#EAB308"
                  strokeWidth={2.2}
                  fill="url(#fftObservedFill)"
                />
                <Line
                  type="monotone"
                  dataKey="natural_reference"
                  name="Natural Camera 1/f Reference"
                  stroke="#10B981"
                  strokeDasharray="5 4"
                  strokeWidth={1.8}
                  dot={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-3 grid grid-cols-3 gap-2.5 border-t border-[#1F242D] pt-3">
            <div className="rounded-xl border border-[#1F242D] bg-[#090A0D] p-2.5">
              <p className="text-[11px] text-[#8B949E]">HF / LF Ratio</p>
              <p className="mt-0.5 font-mono text-sm font-semibold text-[#F3F4F6]">
                {fft.high_freq_energy_ratio.toFixed(3)}
              </p>
            </div>
            <div className="rounded-xl border border-[#1F242D] bg-[#090A0D] p-2.5">
              <p className="text-[11px] text-[#8B949E]">Spectral Slope</p>
              <p className="mt-0.5 font-mono text-sm font-semibold text-[#F3F4F6]">
                {fft.spectral_slope.toFixed(2)}
              </p>
            </div>
            <div className="rounded-xl border border-[#1F242D] bg-[#090A0D] p-2.5">
              <p className="text-[11px] text-[#8B949E]">Periodic Peak Score</p>
              <p
                className={`mt-0.5 font-mono text-sm font-semibold ${
                  fft.periodic_peak_score >= 0.55
                    ? "text-[#F43F5E]"
                    : fft.periodic_peak_score >= 0.35
                      ? "text-[#F97316]"
                      : "text-[#10B981]"
                }`}
              >
                {(fft.periodic_peak_score * 100).toFixed(1)}%
              </p>
            </div>
          </div>
        </div>

        {/* Pure Neutral Obsidian 2D Spectrum Preview */}
        <div className="flex flex-col justify-between rounded-2xl border border-[#1F242D] bg-[#0D0F14] p-4 lg:col-span-2">
          <div>
            <h4 className="text-sm font-semibold text-[#F3F4F6]">
              2D Log-Magnitude Spectrum
            </h4>
            <p className="mt-0.5 text-xs text-[#8B949E]">
              Hann-windowed DC-centered Fourier transform
            </p>
            <div className="obsidian-viewport mt-3 flex items-center justify-center rounded-xl border border-[#1F242D] p-2">
              <img
                src={fft.fft_spectrum_b64}
                alt="2D FFT Magnitude Spectrum"
                className="h-56 w-56 rounded-lg object-contain"
              />
            </div>
          </div>

          <p className="mt-3 rounded-xl border border-[#1F242D] bg-[#090A0D] p-3 text-xs leading-relaxed text-[#8B949E]">
            {fft.interpretation}
          </p>
        </div>
      </div>
    </div>
  );
}
