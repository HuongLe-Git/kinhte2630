import { ProvinceData } from "../data/growthData";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, LineChart, Line } from "recharts";
import { BarChart3, LineChart as LineIcon, TrendingUp, HelpCircle, Layers } from "lucide-react";
import { useState } from "react";
import { motion } from "motion/react";

interface ComparisonChartProps {
  compareList: ProvinceData[];
  allProvinces: ProvinceData[];
  onRemoveFromCompare: (province: ProvinceData) => void;
  onClearCompare: () => void;
}

type ChartType = "bar" | "line";
type MetricType = "grdp" | "perCapitaGdp";

export default function ComparisonChart({
  compareList,
  allProvinces,
  onRemoveFromCompare,
  onClearCompare,
}: ComparisonChartProps) {
  const [chartType, setChartType] = useState<ChartType>("bar");
  const [metricType, setMetricType] = useState<MetricType>("grdp");
  const [viewMode, setViewMode] = useState<"all" | "selected">("all");

  const currentDataList = viewMode === "all" ? allProvinces : compareList;

  // Format data specifically for Recharts mapping
  const chartData = currentDataList.map((prov) => ({
    name: prov.name.replace("Tỉnh ", "").replace("TP. ", ""),
    "Giai đoạn 2026-2030 (%)": prov.grdpPeriod,
    "Mục tiêu 2026 (%)": prov.grdp2026,
    "Thực hiện Q1/2026 (%)": prov.grdpQ1_2026,
    "GDP đầu người 2030 (USD/VND)": prov.perCapitaGdp2030,
    "Mục tiêu đầu người 2026 (USD/VND)": prov.perCapitaGdp2026,
    fullName: prov.name,
  }));

  return (
    <div id="comparison-chart-panel" className="bento-card p-5">
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 mb-6">
        <div>
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-blue-600" />
            Biểu đồ So sánh Kinh tế Trực quan
          </h2>
          <p className="text-xs text-slate-500">
            {viewMode === "all" 
              ? "Đang hiển thị so sánh toàn bộ 34 tỉnh thành vĩ mô cả nước" 
              : `Đang so sánh ${compareList.length} địa phương đã chọn`}
          </p>
        </div>

        {/* Chart Configuration Controls */}
        <div className="flex flex-wrap items-center gap-2">
          {/* View Mode Toggle */}
          <div className="bg-slate-100 p-0.5 rounded-lg flex text-xs font-semibold">
            <button
              onClick={() => setViewMode("all")}
              className={`px-3 py-1.5 rounded-md transition-all ${
                viewMode === "all" ? "bg-white text-slate-800 shadow-sm" : "text-slate-500 hover:text-slate-800"
              }`}
            >
              Toàn bộ 34 địa phương
            </button>
            <button
              onClick={() => setViewMode("selected")}
              className={`px-3 py-1.5 rounded-md transition-all flex items-center gap-1 ${
                viewMode === "selected" ? "bg-white text-slate-800 shadow-sm" : "text-slate-500 hover:text-slate-800"
              }`}
            >
              Đã chọn ({compareList.length})
            </button>
          </div>

          {/* Select Indicator */}
          <div className="bg-slate-100 p-0.5 rounded-lg flex text-xs font-semibold">
            <button
              onClick={() => setMetricType("grdp")}
              className={`px-3 py-1.5 rounded-md transition-all ${
                metricType === "grdp" ? "bg-white text-slate-800 shadow-sm" : "text-slate-500 hover:text-slate-800"
              }`}
            >
              Chỉ số GRDP (%)
            </button>
            <button
              onClick={() => setMetricType("perCapitaGdp")}
              className={`px-3 py-1.5 rounded-md transition-all ${
                metricType === "perCapitaGdp" ? "bg-white text-slate-800 shadow-sm" : "text-slate-500 hover:text-slate-800"
              }`}
            >
              GRDP đầu người
            </button>
          </div>

          {/* Select Chart Type */}
          <div className="bg-slate-100 p-0.5 rounded-lg flex text-xs">
            <button
              onClick={() => setChartType("bar")}
              title="Biểu đồ cột"
              className={`p-1.5 rounded-md transition-all ${
                chartType === "bar" ? "bg-white text-slate-800 shadow-sm" : "text-slate-400 hover:text-slate-800"
              }`}
            >
              <BarChart3 className="w-4 h-4" />
            </button>
            <button
              onClick={() => setChartType("line")}
              title="Biểu đồ đường"
              className={`p-1.5 rounded-md transition-all ${
                chartType === "line" ? "bg-white text-slate-800 shadow-sm" : "text-slate-400 hover:text-slate-800"
              }`}
            >
              <LineIcon className="w-4 h-4" />
            </button>
          </div>

          {/* Clear button */}
          {compareList.length > 0 && (
            <button
              onClick={onClearCompare}
              className="text-xs font-semibold text-rose-600 bg-rose-50 px-2.5 py-1.5 rounded-lg hover:bg-rose-100 transition-colors"
            >
              Xóa hết ({compareList.length})
            </button>
          )}
        </div>
      </div>

      {/* Render Chart or Empty state if selected list is empty */}
      {viewMode === "selected" && compareList.length === 0 ? (
        <div id="comparison-chart-empty" className="p-8 text-center flex flex-col items-center justify-center min-h-[320px] bg-slate-50/50 rounded-xl border border-dashed border-slate-200">
          <div className="p-4 bg-blue-50 text-blue-500 rounded-full mb-3 border border-blue-100">
            <BarChart3 className="w-8 h-8" />
          </div>
          <h3 className="text-base font-bold text-slate-800">Chưa có dữ liệu so sánh tùy chọn</h3>
          <p className="text-xs text-slate-500 max-w-sm mt-1 mb-4">
            Hãy click chọn các tỉnh thành từ bản đồ hoặc bảng danh sách để bắt đầu so sánh mục tiêu phát triển và vẽ biểu đồ riêng.
          </p>
          <button 
            onClick={() => setViewMode("all")}
            className="text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded-lg transition-colors shadow-sm"
          >
            Xem biểu đồ toàn bộ 34 địa phương
          </button>
        </div>
      ) : (
        /* Recharts Wrapper Box */
        <div className="w-full h-[320px] mb-6">
          <ResponsiveContainer width="100%" height="100%">
            {chartType === "bar" ? (
              <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis 
                  dataKey="name" 
                  stroke="#64748b" 
                  fontSize={viewMode === "all" ? 9 : 11} 
                  fontWeight={600}
                  angle={viewMode === "all" ? -45 : 0}
                  textAnchor={viewMode === "all" ? "end" : "middle"}
                  height={viewMode === "all" ? 65 : 30}
                  interval={0}
                />
                <YAxis stroke="#64748b" fontSize={11} />
                <Tooltip 
                  contentStyle={{ backgroundColor: "rgba(15, 23, 42, 0.95)", border: "none", borderRadius: "12px", color: "#fff" }}
                  itemStyle={{ fontSize: "11px" }}
                />
                <Legend wrapperStyle={{ fontSize: "11px", marginTop: "10px" }} />
                {metricType === "grdp" ? (
                  <>
                    <Bar dataKey="Giai đoạn 2026-2030 (%)" fill="#10b981" radius={[2, 2, 0, 0]} />
                    <Bar dataKey="Mục tiêu 2026 (%)" fill="#f59e0b" radius={[2, 2, 0, 0]} />
                    <Bar dataKey="Thực hiện Q1/2026 (%)" fill="#0ea5e9" radius={[2, 2, 0, 0]} />
                  </>
                ) : (
                  <>
                    <Bar dataKey="GDP đầu người 2030 (USD/VND)" fill="#6366f1" radius={[2, 2, 0, 0]} />
                    <Bar dataKey="Mục tiêu đầu người 2026 (USD/VND)" fill="#a855f7" radius={[2, 2, 0, 0]} />
                  </>
                )}
              </BarChart>
            ) : (
              <LineChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis 
                  dataKey="name" 
                  stroke="#64748b" 
                  fontSize={viewMode === "all" ? 9 : 11} 
                  fontWeight={600}
                  angle={viewMode === "all" ? -45 : 0}
                  textAnchor={viewMode === "all" ? "end" : "middle"}
                  height={viewMode === "all" ? 65 : 30}
                  interval={0}
                />
                <YAxis stroke="#64748b" fontSize={11} />
                <Tooltip 
                  contentStyle={{ backgroundColor: "rgba(15, 23, 42, 0.95)", border: "none", borderRadius: "12px", color: "#fff" }}
                  itemStyle={{ fontSize: "11px" }}
                />
                <Legend wrapperStyle={{ fontSize: "11px", marginTop: "10px" }} />
                {metricType === "grdp" ? (
                  <>
                    <Line type="monotone" dataKey="Giai đoạn 2026-2030 (%)" stroke="#10b981" strokeWidth={viewMode === "all" ? 1.5 : 3} dot={viewMode === "all" ? { r: 1.5 } : { r: 4 }} />
                    <Line type="monotone" dataKey="Mục tiêu 2026 (%)" stroke="#f59e0b" strokeWidth={viewMode === "all" ? 1.5 : 2.5} dot={viewMode === "all" ? { r: 1.5 } : { r: 4 }} />
                    <Line type="monotone" dataKey="Thực hiện Q1/2026 (%)" stroke="#0ea5e9" strokeWidth={viewMode === "all" ? 1.5 : 2.5} dot={viewMode === "all" ? { r: 1.5 } : { r: 4 }} />
                  </>
                ) : (
                  <>
                    <Line type="monotone" dataKey="GDP đầu người 2030 (USD/VND)" stroke="#6366f1" strokeWidth={viewMode === "all" ? 1.5 : 3} dot={viewMode === "all" ? { r: 1.5 } : { r: 4 }} />
                    <Line type="monotone" dataKey="Mục tiêu đầu người 2026 (USD/VND)" stroke="#a855f7" strokeWidth={viewMode === "all" ? 1.5 : 2.5} dot={viewMode === "all" ? { r: 1.5 } : { r: 4 }} />
                  </>
                )}
              </LineChart>
            )}
          </ResponsiveContainer>
        </div>
      )}

      {/* Selected Provinces Chips with clear controls */}
      <div className="flex flex-wrap items-center gap-2 pt-4 border-t border-slate-100">
        <span className="text-xs font-semibold text-slate-400">Địa phương đã chọn ({compareList.length}):</span>
        <div className="flex flex-wrap gap-1.5 flex-1">
          {compareList.map((prov) => (
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              key={prov.id}
              className="inline-flex items-center gap-1.5 bg-slate-50 hover:bg-slate-100 border border-slate-200/60 rounded-full px-2.5 py-1 text-xs text-slate-700 transition-colors"
            >
              <span className="font-bold">{prov.name.replace("Tỉnh ", "").replace("TP. ", "")}</span>
              <span className="text-[10px] text-slate-400">({prov.grdpPeriodText})</span>
              <button 
                onClick={() => onRemoveFromCompare(prov)}
                className="text-slate-400 hover:text-rose-600 font-bold ml-1 rounded-full w-3.5 h-3.5 flex items-center justify-center hover:bg-rose-50"
              >
                ×
              </button>
            </motion.div>
          ))}
          {compareList.length === 0 && (
            <span className="text-xs text-slate-400 italic">Nhấn biểu tượng thêm (+) trong bảng hoặc chọn trên bản đồ để lập danh sách so sánh tùy chọn</span>
          )}
        </div>
      </div>

      {/* Warning on different units */}
      {metricType === "perCapitaGdp" && (
        <div className="mt-3 p-3 bg-amber-50 text-[11px] text-amber-700 border border-amber-100 rounded-xl flex items-start gap-2">
          <HelpCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <p>
            <strong>Lưu ý về đơn vị:</strong> Đa số các tỉnh tính GDP đầu người theo <strong>USD</strong>, tuy nhiên một số tỉnh miền núi phía Bắc và Tây Nguyên (như Thái Nguyên, Lâm Đồng, Hà Tĩnh) trong Nghị quyết gốc quy định chỉ số theo <strong>Triệu đồng</strong>. Chúng tôi đã chuẩn hóa tỉ giá tượng trưng (1 USD ~ 25.000 VND) trên biểu đồ để so sánh trực quan, vui lòng xem chi tiết ở bảng dữ liệu.
          </p>
        </div>
      )}
    </div>
  );
}
