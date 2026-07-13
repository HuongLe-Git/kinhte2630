import { nationalIndicators } from "../data/growthData";
import { Award, Target, TrendingUp, ChevronDown, ChevronUp } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { useState } from "react";

export default function NationalTargets() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div id="national-targets" className="bento-card p-4 transition-all border border-slate-200">
      {/* Clickable Header for Collapsible Dropdown */}
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between text-left focus:outline-none"
      >
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-blue-50 text-blue-600 rounded-xl border border-blue-100 shrink-0">
            <Target className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[9px] font-bold text-blue-600 bg-blue-50 border border-blue-100 px-2 py-0.5 rounded-full uppercase tracking-wider">
              Chỉ tiêu vĩ mô • Kết luận số 18-KL/TW
            </span>
            <h2 className="text-sm sm:text-base font-extrabold text-slate-950 mt-1 tracking-tight flex items-center gap-2">
              Mục tiêu Phát triển Quốc gia 2026 - 2030 
              <span className="text-xs font-normal text-slate-500 hidden sm:inline">(Trung ương Đảng khóa XIV)</span>
            </h2>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-slate-500 hidden sm:inline">
            {isOpen ? "Thu gọn" : "Xem chi tiết chỉ tiêu quốc gia"}
          </span>
          <div className="p-1.5 hover:bg-slate-100 rounded-lg transition-colors text-slate-600">
            {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </div>
        </div>
      </button>

      {/* Dropdown Content */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2, ease: "easeInOut" }}
            className="overflow-hidden"
          >
            <div className="pt-5 border-t border-slate-100 mt-4 space-y-5">
              <p className="text-xs text-slate-500">Hội nghị lần thứ hai Ban Chấp hành Trung ương Đảng khóa XIV định hướng vĩ mô quốc gia:</p>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-[#f0fdf4] border border-[#bbf7d0] p-4 rounded-xl transition-all">
                  <div className="flex items-center gap-2 text-emerald-700 font-semibold text-xs mb-1">
                    <TrendingUp className="w-4 h-4 text-emerald-600" />
                    <span className="label-s !text-emerald-700">Tăng trưởng GDP</span>
                  </div>
                  <div className="text-2xl font-black text-emerald-950">&gt; 10%/năm</div>
                  <p className="text-[11px] text-emerald-700/80 mt-1">Phấn đấu đạt tăng trưởng ở mức 2 con số</p>
                </div>

                <div className="bg-[#eff6ff] border border-[#bfdbfe] p-4 rounded-xl transition-all">
                  <div className="flex items-center gap-2 text-blue-700 font-semibold text-xs mb-1">
                    <Award className="w-4 h-4 text-blue-600" />
                    <span className="label-s !text-blue-700">GDP đầu người (2030)</span>
                  </div>
                  <div className="text-2xl font-black text-blue-950">8.500 USD</div>
                  <p className="text-[11px] text-blue-700/80 mt-1">Nước đang phát triển có thu nhập trung bình cao</p>
                </div>

                <div className="bg-[#faf5ff] border border-[#e9d5ff] p-4 rounded-xl transition-all">
                  <div className="flex items-center gap-2 text-purple-700 font-semibold text-xs mb-1">
                    <TrendingUp className="w-4 h-4 text-purple-600" />
                    <span className="label-s !text-purple-700">Chế biến, Chế tạo / GDP</span>
                  </div>
                  <div className="text-2xl font-black text-purple-950">28%</div>
                  <p className="text-[11px] text-purple-700/80 mt-1">Giá trị gia tăng bình quân 2.400 USD/người</p>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="min-w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-100 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                      <th className="py-2 px-1">Chỉ tiêu vĩ mô quốc gia</th>
                      <th className="py-2 px-1 text-right">Mục tiêu 2026 - 2030</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50 text-xs">
                    {nationalIndicators.slice(2).map((item, idx) => (
                      <tr 
                        key={idx} 
                        className="hover:bg-slate-50/50 transition-colors"
                      >
                        <td className="py-2 px-1 font-medium text-slate-700">{item.indicator}</td>
                        <td className="py-2 px-1 text-right font-bold text-emerald-600">{item.target}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
