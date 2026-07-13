import { useState, useMemo } from "react";
import { provincesData, ProvinceData } from "./data/growthData";
import NationalTargets from "./components/NationalTargets";
import InteractiveMap from "./components/InteractiveMap";
import ComparisonChart from "./components/ComparisonChart";
import { Search, SlidersHorizontal, ArrowUpDown, Layers, FileSpreadsheet, Plus, Check, TrendingUp, DollarSign } from "lucide-react";
import { motion } from "motion/react";

export default function App() {
  // Navigation & interaction states
  const [selectedProvince, setSelectedProvince] = useState<ProvinceData | null>(provincesData[0]); // Default to Ha Noi
  const [compareList, setCompareList] = useState<ProvinceData[]>([
    provincesData[0], // Ha Noi
    provincesData[1], // TP HCM
    provincesData[2], // Hai Phong
  ]);

  // Search & Filter states
  const [searchTerm, setSearchInput] = useState("");
  const [sortBy, setSortBy] = useState<"name" | "grdpPeriod" | "perCapitaGdp2030">("grdpPeriod");
  const [sortOrder, setSortByOrder] = useState<"asc" | "desc">("desc");

  // Toggle single province selection
  const handleSelectProvince = (province: ProvinceData) => {
    setSelectedProvince(province);
    
    // Smooth scroll to profile on mobile/small screens so user notices the profile update below
    if (window.innerWidth < 1024) {
      setTimeout(() => {
        const element = document.getElementById("province-detail-profile");
        if (element) {
          element.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      }, 80);
    }
  };

  // Toggle province in comparison list
  const handleToggleCompare = (province: ProvinceData) => {
    const exists = compareList.some((p) => p.id === province.id);
    if (exists) {
      setCompareList(compareList.filter((p) => p.id !== province.id));
    } else {
      if (compareList.length >= 8) {
        alert("Bạn chỉ có thể so sánh tối đa 8 địa phương cùng lúc để đảm bảo tính trực quan của biểu đồ.");
        return;
      }
      setCompareList([...compareList, province]);
    }
  };

  const handleRemoveFromCompare = (province: ProvinceData) => {
    setCompareList(compareList.filter((p) => p.id !== province.id));
  };

  const handleClearCompare = () => {
    setCompareList([]);
  };

  // Filtered and sorted province data
  const processedProvinces = useMemo(() => {
    let result = [...provincesData];

    // Search query filter
    if (searchTerm.trim() !== "") {
      const query = searchTerm.toLowerCase();
      result = result.filter(
        (p) =>
          p.name.toLowerCase().includes(query) ||
          p.id.toLowerCase().includes(query)
      );
    }

    // Sorting logic
    result.sort((a, b) => {
      let valA: any = a[sortBy];
      let valB: any = b[sortBy];

      if (typeof valA === "string") valA = valA.toLowerCase();
      if (typeof valB === "string") valB = valB.toLowerCase();

      if (valA < valB) return sortOrder === "asc" ? -1 : 1;
      if (valA > valB) return sortOrder === "asc" ? 1 : -1;
      return 0;
    });

    return result;
  }, [searchTerm, sortBy, sortOrder]);

  const toggleSort = (field: "name" | "grdpPeriod" | "perCapitaGdp2030") => {
    if (sortBy === field) {
      setSortByOrder(sortOrder === "asc" ? "desc" : "asc");
    } else {
      setSortBy(field);
      setSortByOrder("desc");
    }
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-800 font-sans pb-12 selection:bg-blue-100 selection:text-blue-950">
      
      {/* Decorative background gradients */}
      <div className="absolute top-0 inset-x-0 h-[480px] bg-gradient-to-b from-blue-500/10 via-indigo-500/5 to-transparent pointer-events-none -z-10" />

      {/* Main Container */}
      <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        
        {/* Header Section */}
        <header className="border-b border-slate-200 pb-5 mb-8">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold text-blue-700 bg-blue-50 border border-blue-150 px-2.5 py-1 rounded-full w-fit">
              <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse" />
              Nghị quyết số 169/NQ-CP của Chính phủ
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-950 tracking-tight mt-1.5">
              Mục tiêu Tăng trưởng Kinh tế Địa phương 2026 - 2030
            </h1>
          </div>
        </header>

        {/* Top National Indicators & Quick Info Panel */}
        <section className="mb-8">
          <NationalTargets />
        </section>

        {/* TOP INTERACTIVE SECTION: Map & Detailed Profile next to it */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch mb-8">
          
          {/* LEFT: Map (7 Columns on LG) */}
          <div className="lg:col-span-7 flex flex-col h-full">
            <InteractiveMap 
              provinces={provincesData}
              selectedProvince={selectedProvince}
              onSelectProvince={handleSelectProvince}
              selectedCompareList={compareList}
              onToggleCompare={handleToggleCompare}
            />
          </div>

          {/* RIGHT: Selected Province Detailed Bento Grid Profile (5 Columns on LG) */}
          <div id="province-detail-profile" className="lg:col-span-5 bento-card p-5 flex flex-col justify-between h-full min-h-[500px] scroll-mt-6">
            {selectedProvince ? (
              <div className="space-y-4">
                <div className="border-b border-slate-200 pb-3 flex justify-between items-end">
                  <div>
                    <span className="label-s block text-[10px] uppercase tracking-wider text-blue-600 font-bold">Hồ sơ phát triển</span>
                    <h3 className="text-xl font-extrabold text-slate-950 mt-1">{selectedProvince.name}</h3>
                  </div>
                  <span className="text-xs bg-slate-100 text-slate-700 px-2.5 py-1 rounded-lg font-semibold border border-slate-200">
                    {selectedProvince.region}
                  </span>
                </div>

                {/* Complete macro indicators table */}
                <div className="border border-slate-200 rounded-xl overflow-hidden divide-y divide-slate-100 bg-white shadow-sm text-xs">
                  <div className="grid grid-cols-12 p-2.5 bg-slate-50/40 hover:bg-slate-50 transition-colors items-center">
                    <span className="col-span-7 font-semibold text-slate-600">Tăng trưởng GRDP (2026-2030)</span>
                    <span className="col-span-5 font-extrabold text-emerald-700 text-right">{selectedProvince.grdpPeriodText}</span>
                  </div>
                  <div className="grid grid-cols-12 p-2.5 bg-white hover:bg-slate-50 transition-colors items-center">
                    <span className="col-span-7 font-semibold text-slate-600">Mục tiêu GRDP năm 2026</span>
                    <span className="col-span-5 font-bold text-slate-900 text-right">{selectedProvince.grdp2026Text}</span>
                  </div>
                  <div className="grid grid-cols-12 p-2.5 bg-slate-50/40 hover:bg-slate-50 transition-colors items-center">
                    <span className="col-span-7 font-semibold text-slate-600">Thực hiện GRDP Q1/2026</span>
                    <span className="col-span-5 font-bold text-blue-600 text-right">{selectedProvince.grdpQ1_2026Text}</span>
                  </div>
                  <div className="grid grid-cols-12 p-2.5 bg-white hover:bg-slate-50 transition-colors items-center">
                    <span className="col-span-7 font-semibold text-slate-600">GDP đầu người năm 2026</span>
                    <span className="col-span-5 font-bold text-slate-800 text-right">{selectedProvince.perCapitaGdp2026Text}</span>
                  </div>
                  <div className="grid grid-cols-12 p-2.5 bg-slate-50/40 hover:bg-slate-50 transition-colors items-center">
                    <span className="col-span-7 font-semibold text-slate-600">GDP đầu người năm 2030</span>
                    <span className="col-span-5 font-bold text-indigo-600 text-right">{selectedProvince.perCapitaGdp2030Text}</span>
                  </div>
                  <div className="grid grid-cols-12 p-2.5 bg-white hover:bg-slate-50 transition-colors items-center">
                    <span className="col-span-7 font-semibold text-slate-600">Mục tiêu chỉ số IIP</span>
                    <span className="col-span-5 font-bold text-slate-800 text-right">{selectedProvince.iipPeriod}</span>
                  </div>
                  <div className="grid grid-cols-12 p-2.5 bg-slate-50/40 hover:bg-slate-50 transition-colors items-center">
                    <span className="col-span-7 font-semibold text-slate-600">Thực hiện IIP Q1/2026</span>
                    <span className="col-span-5 font-bold text-slate-800 text-right">{selectedProvince.iipQ1_2026}</span>
                  </div>
                  <div className="grid grid-cols-12 p-2.5 bg-white hover:bg-slate-50 transition-colors items-center">
                    <span className="col-span-7 font-semibold text-slate-600">Chế biến chế tạo năm 2030</span>
                    <span className="col-span-5 font-bold text-pink-600 text-right">{selectedProvince.processingRatio2030}</span>
                  </div>
                  <div className="grid grid-cols-12 p-2.5 bg-slate-50/40 hover:bg-slate-50 transition-colors items-center">
                    <span className="col-span-5 font-semibold text-slate-600">Mục tiêu giảm nghèo</span>
                    <span className="col-span-7 font-bold text-rose-600 text-right break-words">{selectedProvince.povertyReduction}</span>
                  </div>
                  <div className="grid grid-cols-12 p-2.5 bg-white hover:bg-slate-50 transition-colors items-center">
                    <span className="col-span-7 font-semibold text-slate-600">Chỉ số phát triển HDI 2030</span>
                    <span className="col-span-5 font-bold text-violet-700 text-right">{selectedProvince.hdi2030}</span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="py-12 text-center text-slate-400">
                Hãy click vào một địa phương trên bản đồ để xem hồ sơ phát triển kinh tế vĩ mô chi tiết.
              </div>
            )}
          </div>

        </section>

        {/* BOTTOM LAYOUT: Search Table & Comparison Chart */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-stretch mb-8">
          
          {/* LEFT: Search, Filters & Data Table list (5 Columns on XL) */}
          <div className="xl:col-span-5 space-y-6 flex flex-col h-full">
            
            {/* Lọc dữ liệu thông minh Box */}
            <div className="bento-card p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <SlidersHorizontal className="w-4 h-4 text-blue-600" />
                  Công cụ lọc dữ liệu thông minh
                </h3>
                {searchTerm && (
                  <button
                    onClick={() => {
                      setSearchInput("");
                    }}
                    className="text-xs font-semibold text-rose-600 hover:text-rose-700"
                  >
                    Xóa bộ lọc
                  </button>
                )}
              </div>

              <div className="relative">
                <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Tìm kiếm tỉnh thành..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-xs font-semibold focus:bg-white focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 transition-all duration-150"
                />
              </div>
            </div>

            {/* Bảng danh sách địa phương tra cứu */}
            <div className="bento-card overflow-hidden flex flex-col flex-1">
              <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50/50">
                <span className="label-s flex items-center gap-1.5 !text-slate-500">
                  <Layers className="w-3.5 h-3.5 text-blue-600" />
                  Danh sách kết quả ({processedProvinces.length})
                </span>
                <span className="text-[11px] text-slate-500 font-medium">Bấm tiêu đề cột để sắp xếp</span>
              </div>

              <div className="overflow-x-auto flex-1 max-h-[460px] scrollbar-thin">
                <table className="min-w-full text-left border-collapse">
                  <thead className="bg-slate-100 sticky top-0 z-10">
                    <tr className="border-b border-slate-100 text-xs font-semibold text-slate-500 select-none">
                      <th 
                        onClick={() => toggleSort("name")}
                        className="py-3 px-4 cursor-pointer hover:bg-slate-100/50 transition-colors"
                      >
                        <div className="flex items-center gap-1">
                          <span>Địa phương / Tỉnh thành</span>
                          <ArrowUpDown className="w-3 h-3 text-slate-400" />
                        </div>
                      </th>
                      <th 
                        onClick={() => toggleSort("grdpPeriod")}
                        className="py-3 px-4 cursor-pointer hover:bg-slate-100/50 transition-colors text-right"
                      >
                        <div className="flex items-center gap-1 justify-end">
                          <span>GRDP 26-30</span>
                          <ArrowUpDown className="w-3 h-3 text-slate-400" />
                        </div>
                      </th>
                      <th className="py-3 px-4 text-right">Q1/2026</th>
                      <th 
                        onClick={() => toggleSort("perCapitaGdp2030")}
                        className="py-3 px-4 cursor-pointer hover:bg-slate-100/50 transition-colors text-right"
                      >
                        <div className="flex items-center gap-1 justify-end">
                          <span>GDP đầu người 2030</span>
                          <ArrowUpDown className="w-3 h-3 text-slate-400" />
                        </div>
                      </th>
                      <th className="py-3 px-4 text-center">So sánh</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50 text-xs">
                    {processedProvinces.map((prov) => {
                      const isSelected = selectedProvince?.id === prov.id;
                      const isComparing = compareList.some((p) => p.id === prov.id);

                      return (
                        <tr 
                          key={prov.id}
                          onClick={() => handleSelectProvince(prov)}
                          className={`group hover:bg-slate-50 transition-all duration-150 cursor-pointer ${
                            isSelected ? "bg-blue-50/50 font-bold border-l-4 border-l-blue-600" : ""
                          }`}
                        >
                          <td className="py-3.5 px-4">
                            <div className="font-bold text-slate-900 flex items-center gap-1.5">
                              {prov.name}
                              {prov.grdpPeriod >= 11 && (
                                <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-500" title="Tăng trưởng vượt trội" />
                              )}
                            </div>
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            <span className="font-bold text-emerald-600 text-sm">{prov.grdpPeriodText}</span>
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            <span className="font-semibold text-slate-600">{prov.grdpQ1_2026Text}</span>
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            <span className="font-semibold text-slate-700">{prov.perCapitaGdp2030Text}</span>
                          </td>
                          <td className="py-3.5 px-4 text-center" onClick={(e) => e.stopPropagation()}>
                            <button
                              onClick={() => handleToggleCompare(prov)}
                              className={`p-1.5 rounded-lg transition-all ${
                                isComparing 
                                  ? "bg-rose-50 text-rose-600 border border-rose-100" 
                                  : "bg-slate-50 hover:bg-slate-100 text-slate-400 hover:text-slate-600 border border-transparent"
                              }`}
                              title={isComparing ? "Xóa khỏi danh sách so sánh" : "Thêm vào danh sách so sánh"}
                            >
                              {isComparing ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                            </button>
                          </td>
                        </tr>
                      );
                    })}

                    {processedProvinces.length === 0 && (
                      <tr>
                        <td colSpan={5} className="py-12 px-4 text-center text-slate-400">
                          Không tìm thấy tỉnh thành nào đáp ứng tiêu chuẩn lọc dữ liệu. Vui lòng thử lại.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

          </div>

          {/* RIGHT: Comparison charts visual block (7 Columns on XL) */}
          <div className="xl:col-span-7">
            <ComparisonChart 
              compareList={compareList}
              allProvinces={provincesData}
              onRemoveFromCompare={handleRemoveFromCompare}
              onClearCompare={handleClearCompare}
            />
          </div>

        </div>

      </div>
    </div>
  );
}
