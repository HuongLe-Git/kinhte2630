import { ProvinceData } from "../data/growthData";
import { Info, Map, Check, Search, ZoomIn, ZoomOut, RotateCcw } from "lucide-react";
import { motion } from "motion/react";
import React, { useState, useEffect, useMemo, useRef } from "react";

// --- Vietnamese Name Normalization and Matching Engine ---
function removeVietnameseAccents(str: string): string {
  return str
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D");
}

function normalizeName(name: string): string {
  if (!name) return "";
  let s = name.toLowerCase();
  s = s.replace(/\btỉnh\b/g, "")
       .replace(/\btp\b/g, "")
       .replace(/\bthành phố\b/g, "")
       .replace(/\bquận\b/g, "")
       .replace(/\bhuyện\b/g, "")
       .replace(/[\s\.\,\-]+/g, " ")
       .trim();
  return removeVietnameseAccents(s);
}

// --- Geographic Centroid Calculator ---
function getCentroid(geometry: any): [number, number] | null {
  if (!geometry) return null;
  let totalLng = 0, totalLat = 0, count = 0;
  
  const processRing = (ring: number[][]) => {
    ring.forEach(([lng, lat]) => {
      if (typeof lng === "number" && typeof lat === "number" && !isNaN(lng) && !isNaN(lat)) {
        totalLng += lng;
        totalLat += lat;
        count++;
      }
    });
  };

  if (geometry.type === "Polygon") {
    geometry.coordinates.forEach(processRing);
  } else if (geometry.type === "MultiPolygon") {
    geometry.coordinates.forEach((poly: any) => poly.forEach(processRing));
  }

  if (count === 0) return null;
  return [totalLng / count, totalLat / count];
}

interface InteractiveMapProps {
  provinces: ProvinceData[];
  selectedProvince: ProvinceData | null;
  onSelectProvince: (province: ProvinceData) => void;
  selectedCompareList: ProvinceData[];
  onToggleCompare: (province: ProvinceData) => void;
}

export default function InteractiveMap({
  provinces,
  selectedProvince,
  onSelectProvince,
  selectedCompareList,
  onToggleCompare,
}: InteractiveMapProps) {
  const [hoveredProvince, setHoveredProvince] = useState<ProvinceData | null>(null);
  const [tooltipPos, setTooltipPos] = useState({ x: 0, y: 0 });
  const [geoJsonData, setGeoJsonData] = useState<any | null>(null);

  // Zoom, pan and dragging states
  const [zoom, setZoom] = useState(1.15);
  const [pan, setPan] = useState({ x: -10, y: -25 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [dragStartPos, setDragStartPos] = useState({ x: 0, y: 0 });

  // Map searching states
  const [mapSearchTerm, setMapSearchTerm] = useState("");
  const [mapSearchOpen, setMapSearchOpen] = useState(false);

  const filteredMapProvinces = useMemo(() => {
    if (!mapSearchTerm.trim()) return [];
    const normSearch = normalizeName(mapSearchTerm);
    return provinces.filter((p) => {
      const normName = normalizeName(p.name);
      return normName.includes(normSearch);
    });
  }, [mapSearchTerm, provinces]);

  // Load custom GeoJSON map containing Hoang Sa and Truong Sa
  useEffect(() => {
    fetch("./vietnam.geojson")
      .then((res) => {
        if (!res.ok) throw new Error("File not found");
        return res.json();
      })
      .then((data) => {
        if (data && data.type === "FeatureCollection" && data.features && data.features.length > 0) {
          setGeoJsonData(data);
          console.log("Successfully loaded custom Vietnam GeoJSON map with", data.features.length, "features.");
        }
      })
      .catch((err) => {
        console.error("Error loading vietnam.geojson:", err);
      });
  }, []);

  const handleMouseMove = (e: React.MouseEvent) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    const tooltipWidth = 220;
    const tooltipHeight = 150;
    
    let posX = x + 15;
    let posY = y - 10;
    
    if (posX + tooltipWidth > rect.width) {
      posX = x - tooltipWidth - 15;
    }
    if (posY + tooltipHeight > rect.height) {
      posY = y - tooltipHeight - 15;
    }
    
    posX = Math.max(10, posX);
    posY = Math.max(10, posY);
    
    setTooltipPos({
      x: posX,
      y: posY,
    });
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.button !== 0) return; // Only left-click drag
    setIsDragging(true);
    setDragStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
    setDragStartPos({ x: e.clientX, y: e.clientY });
  };

  const handleMouseMoveDrag = (e: React.MouseEvent) => {
    handleMouseMove(e);
    if (!isDragging) return;
    setPan({
      x: e.clientX - dragStart.x,
      y: e.clientY - dragStart.y,
    });
  };

  const handleMouseUpOrLeave = () => {
    setIsDragging(false);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 1) {
      setIsDragging(true);
      const touch = e.touches[0];
      setDragStart({ x: touch.clientX - pan.x, y: touch.clientY - pan.y });
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isDragging || e.touches.length !== 1) return;
    const touch = e.touches[0];
    setPan({
      x: touch.clientX - dragStart.x,
      y: touch.clientY - dragStart.y,
    });
  };

  const handleProvinceClick = (prov: ProvinceData, e: React.MouseEvent) => {
    const dx = Math.abs(e.clientX - dragStartPos.x);
    const dy = Math.abs(e.clientY - dragStartPos.y);
    if (dx > 5 || dy > 5) return; // Too much movement, treat as a pan drag rather than selection
    
    onSelectProvince(prov);
  };

  // Dynamically calculate the geographic bounds of GeoJSON to scale perfectly
  const geoJsonBounds = useMemo(() => {
    if (!geoJsonData || !geoJsonData.features) return null;
    let minLng = 180, maxLng = -180, minLat = 90, maxLat = -90;
    let hasCoords = false;

    const processRing = (ring: number[][]) => {
      ring.forEach(([lng, lat]) => {
        if (typeof lng === "number" && typeof lat === "number" && !isNaN(lng) && !isNaN(lat)) {
          if (lng < minLng) minLng = lng;
          if (lng > maxLng) maxLng = lng;
          if (lat < minLat) minLat = lat;
          if (lat > maxLat) maxLat = lat;
          hasCoords = true;
        }
      });
    };

    geoJsonData.features.forEach((feat: any) => {
      if (!feat.geometry) return;
      const type = feat.geometry.type;
      const coords = feat.geometry.coordinates;
      if (type === "Polygon") {
        coords.forEach(processRing);
      } else if (type === "MultiPolygon") {
        coords.forEach((poly: any) => poly.forEach(processRing));
      }
    });

    if (!hasCoords) return null;

    // Add slight padding to the bounds
    const lngDiff = maxLng - minLng || 1;
    const latDiff = maxLat - minLat || 1;
    return {
      minLng: minLng - lngDiff * 0.03,
      maxLng: maxLng + lngDiff * 0.03,
      minLat: minLat - latDiff * 0.03,
      maxLat: maxLat + latDiff * 0.03,
    };
  }, [geoJsonData]);

  // Robust projection that maintains 100% exact geographic aspect ratio
  const projectCoords = (lng: number, lat: number) => {
    if (!geoJsonBounds) return { x: 0, y: 0 };
    
    // Average latitude is used to calculate Mercator-like cosine correction
    const centerLat = (geoJsonBounds.minLat + geoJsonBounds.maxLat) / 2;
    const centerLng = (geoJsonBounds.minLng + geoJsonBounds.maxLng) / 2;
    const latRad = (centerLat * Math.PI) / 180;
    const cosLat = Math.cos(latRad);
    
    // Convert coordinates to flat grid degrees correcting for latitude cosine
    const projX = (lng - centerLng) * cosLat;
    const projY = lat - centerLat;
    
    // Find scale factor to fit inside our 400x680 viewport preserving aspect ratio
    const minProjX = (geoJsonBounds.minLng - centerLng) * cosLat;
    const maxProjX = (geoJsonBounds.maxLng - centerLng) * cosLat;
    const minProjY = geoJsonBounds.minLat - centerLat;
    const maxProjY = geoJsonBounds.maxLat - centerLat;
    
    const projWidth = maxProjX - minProjX || 1;
    const projHeight = maxProjY - minProjY || 1;
    
    const padding = 4;
    const usableWidth = 400 - 2 * padding;
    const usableHeight = 680 - 2 * padding;
    
    const scale = Math.min(usableWidth / projWidth, usableHeight / projHeight);
    
    const projCenterX = (minProjX + maxProjX) / 2;
    const projCenterY = (minProjY + maxProjY) / 2;
    
    // Project and center around the middle of SVG (200, 340)
    const x = 200 + (projX - projCenterX) * scale;
    const y = 340 - (projY - projCenterY) * scale; // Invert Y as SVG goes down
    
    return { x, y };
  };

  // Convert polygon rings to SVG path string
  const projectGeoJsonRing = (ring: number[][]) => {
    return ring.map((point, idx) => {
      const { x, y } = projectCoords(point[0], point[1]);
      return `${idx === 0 ? "M" : "L"} ${x.toFixed(1)} ${y.toFixed(1)}`;
    }).join(" ") + " Z";
  };

  const projectGeoJsonCoords = (geometry: any) => {
    if (!geometry || !geoJsonBounds) return "";
    if (geometry.type === "Polygon") {
      return geometry.coordinates.map(projectGeoJsonRing).join(" ");
    } else if (geometry.type === "MultiPolygon") {
      return geometry.coordinates.map((poly: any) => {
        return poly.map(projectGeoJsonRing).join(" ");
      }).join(" ");
    }
    return "";
  };

  // Match GeoJSON name properties against provinces data
  const findMatchingProvince = (feature: any) => {
    const props = feature.properties || {};
    const featName = (props["Địa phương"] || props["dia_phuong"] || props.name || props.ten_tinh || props.Name || props.PROVINCE || props.tinh || "").toLowerCase();
    if (!featName) return null;

    const normF = normalizeName(featName);
    if (!normF) return null;

    return provinces.find((p) => {
      const normP = normalizeName(p.name);
      return normP === normF || normP.includes(normF) || normF.includes(normP);
    });
  };

  // Pre-calculate projected centroids for all GeoJSON features to place labels and click points perfectly
  const geoJsonLabels = useMemo(() => {
    if (!geoJsonData || !geoJsonBounds) return [];
    
    return geoJsonData.features.map((feat: any, idx: number) => {
      const geometry = feat.geometry;
      if (!geometry) return null;
      
      const centroid = getCentroid(geometry);
      if (!centroid) return null;
      
      const { x, y } = projectCoords(centroid[0], centroid[1]);
      const matchingProv = findMatchingProvince(feat);
      
      const props = feat.properties || {};
      const featName = props["Địa phương"] || props["dia_phuong"] || props.name || props.ten_tinh || props.Name || props.PROVINCE || props.tinh || `Vùng ${idx + 1}`;
      
      return {
        id: matchingProv ? matchingProv.id : `feat-${idx}`,
        province: matchingProv,
        name: featName,
        x,
        y,
        feat,
      };
    }).filter(Boolean) as Array<{
      id: string;
      province: ProvinceData | null;
      name: string;
      x: number;
      y: number;
      feat: any;
    }>;
  }, [geoJsonData, geoJsonBounds]);

  // Sync center and zoom when selectedProvince changes
  useEffect(() => {
    if (selectedProvince) {
      const label = geoJsonLabels.find((l) => l.province && l.province.id === selectedProvince.id);
      if (label) {
        const S = 2.2; // Zoom level for highlighted province
        setZoom(S);
        setPan({
          x: (200 - label.x) * S,
          y: (340 - label.y) * S,
        });
      }
    } else {
      setZoom(1.15);
      setPan({ x: -10, y: -25 });
    }
  }, [selectedProvince, geoJsonLabels]);

  const isKeyProvince = (id: string) => {
    return id === "ha-noi" || id === "ho-chi-minh" || id === "da-nang" || id === "hai-phong" || id === "can-tho";
  };

  return (
    <div id="interactive-map-panel" className="bento-card p-5 flex flex-col h-full">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3 border-b border-slate-100 pb-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <Map className="w-5 h-5 text-blue-600" />
            Bản đồ Kinh tế Việt Nam 2026 - 2030
          </h2>
          <p className="text-xs text-slate-500">Kéo để di chuyển, cuộn hoặc bấm nút để phóng to/thu nhỏ</p>
        </div>
      </div>

      {/* Map searching input */}
      <div className="mb-3 relative z-30">
        <div className="relative">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={mapSearchTerm}
            onChange={(e) => {
              setMapSearchTerm(e.target.value);
              setMapSearchOpen(true);
            }}
            onFocus={() => setMapSearchOpen(true)}
            placeholder="Tìm kiếm nhanh tỉnh thành trên bản đồ..."
            className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-8 py-2 text-xs font-semibold focus:bg-white focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 transition-all duration-150"
          />
          {mapSearchTerm && (
            <button 
              onClick={() => {
                setMapSearchTerm("");
                setMapSearchOpen(false);
              }}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 font-bold text-sm"
            >
              ×
            </button>
          )}
        </div>
        
        {/* Dropdown list of results */}
        {mapSearchOpen && mapSearchTerm.trim() && (
          <div className="absolute left-0 right-0 mt-1 max-h-40 overflow-y-auto bg-white border border-slate-200 rounded-xl shadow-lg z-50 divide-y divide-slate-100">
            {filteredMapProvinces.length > 0 ? (
              filteredMapProvinces.map((p) => (
                <button
                  key={`map-search-${p.id}`}
                  onClick={() => {
                    onSelectProvince(p);
                    setMapSearchTerm(p.name);
                    setMapSearchOpen(false);
                  }}
                  className="w-full text-left px-4 py-2 text-xs hover:bg-blue-50/50 font-semibold text-slate-800 flex items-center justify-between transition-colors"
                >
                  <span className="text-slate-900">{p.name}</span>
                  <span className="text-[10px] text-blue-600 bg-blue-50 border border-blue-100/50 px-1.5 py-0.5 rounded">
                    GRDP: {p.grdpPeriodText}
                  </span>
                </button>
              ))
            ) : (
              <div className="px-4 py-2 text-xs text-slate-400">Không tìm thấy tỉnh thành nào</div>
            )}
          </div>
        )}
      </div>

      {/* Map body */}
      <div className="flex flex-col gap-4 flex-1 items-stretch">
        {/* Vietnam Map Canvas with Grab/Pan interaction */}
        <div 
          className="relative border border-slate-200 bg-slate-50/70 rounded-xl overflow-hidden flex items-center justify-center p-1 h-[390px] cursor-grab active:cursor-grabbing select-none"
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMoveDrag}
          onMouseUp={handleMouseUpOrLeave}
          onMouseLeave={handleMouseUpOrLeave}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleMouseUpOrLeave}
        >
          {/* Grid overlay */}
          <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(0,0,0,0.02)_1px,transparent_1px),linear-gradient(to_bottom,rgba(0,0,0,0.02)_1px,transparent_1px)] bg-[size:16px_16px] pointer-events-none" />

          {/* Floating Zoom and reset controls */}
          <div className="absolute bottom-3 right-3 z-20 flex flex-col gap-1 bg-white/90 backdrop-blur border border-slate-200 p-1 rounded-xl shadow-sm">
            <button
              onClick={() => setZoom((z) => Math.min(5, z + 0.3))}
              className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-700 transition-colors"
              title="Phóng to (+)"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
            <button
              onClick={() => setZoom((z) => Math.max(0.6, z - 0.3))}
              className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-700 transition-colors"
              title="Thu nhỏ (-)"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <button
              onClick={() => {
                setZoom(1.15);
                setPan({ x: -10, y: -25 });
              }}
              className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-700 transition-colors border-t border-slate-100 mt-0.5 pt-1"
              title="Đặt lại bản đồ"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>

          {geoJsonData && geoJsonBounds ? (
            <svg 
              viewBox="0 0 400 680" 
              className="w-full h-full object-contain relative z-10 select-none animate-fade-in"
            >
              {/* Pan & Zoom interactive group container */}
              <g
                transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}
                style={{
                  transformOrigin: "200px 340px",
                  transition: isDragging ? "none" : "transform 0.18s cubic-bezier(0.16, 1, 0.3, 1)",
                }}
              >
                {/* 1. DYNAMIC CUSTOM GEOJSON RENDERING (Correctly aligned with identical aspect ratio) */}
                <g className="geojson-boundary-group">
                  {geoJsonData.features.map((feat: any, idx: number) => {
                    const geometry = feat.geometry;
                    if (!geometry) return null;

                    const matchingProv = findMatchingProvince(feat);
                    const isSelected = matchingProv && selectedProvince?.id === matchingProv.id;
                    const isHovered = matchingProv && hoveredProvince?.id === matchingProv.id;

                    // Get color based on performance
                    let fillColor = "rgba(226, 232, 240, 0.8)"; // Default soft grey
                    let strokeColor = "rgba(255, 255, 255, 0.95)";
                    let strokeWidth = 0.8;

                    if (matchingProv) {
                      const grdpVal = typeof matchingProv.grdpPeriod === "number" ? matchingProv.grdpPeriod : 10;
                      if (grdpVal >= 11) {
                        fillColor = "rgba(16, 185, 129, 0.25)"; // bright soft emerald
                        strokeColor = "rgba(16, 185, 129, 0.2)";
                      } else if (grdpVal >= 9.5) {
                        fillColor = "rgba(56, 189, 248, 0.25)"; // bright soft sky blue
                        strokeColor = "rgba(56, 189, 248, 0.2)";
                      } else {
                        fillColor = "rgba(245, 158, 11, 0.2)"; // bright soft amber
                        strokeColor = "rgba(245, 158, 11, 0.2)";
                      }
                    }

                    if (isSelected) {
                      fillColor = "rgba(37, 99, 235, 0.6)"; // Rich vibrant blue selection
                      strokeColor = "#1d4ed8";
                      strokeWidth = 2.0;
                    } else if (isHovered) {
                      fillColor = "rgba(59, 130, 246, 0.4)";
                      strokeColor = "#2563eb";
                      strokeWidth = 1.5;
                    }

                    const dPathString = projectGeoJsonCoords(geometry);
                    if (!dPathString) return null;

                    return (
                      <path
                        key={`geojson-feat-${idx}`}
                        d={dPathString}
                        className="transition-all duration-150 cursor-pointer hover:brightness-105"
                        fill={fillColor}
                        stroke={strokeColor}
                        strokeWidth={strokeWidth}
                        onClick={(e) => matchingProv && handleProvinceClick(matchingProv, e)}
                        onMouseEnter={() => matchingProv && setHoveredProvince(matchingProv)}
                        onMouseLeave={() => matchingProv && setHoveredProvince(null)}
                      />
                    );
                  })}
                </g>

                {/* 2. DYNAMIC CENTROID TEXT LABELS AND POINT OVERLAYS (Perfectly aligned using centroid coordinates) */}
                <g className="map-labels-group pointer-events-none select-none">
                  {geoJsonLabels.map((label) => {
                    const isSelected = selectedProvince?.id === label.id;
                    const isHovered = hoveredProvince?.id === label.id;
                    const showLabel = isKeyProvince(label.id) || isSelected || isHovered;

                    if (!showLabel) return null;

                    const textFill = isSelected ? "fill-blue-900 font-extrabold" : "fill-slate-800 font-bold";
                    const provinceShortName = label.name
                      .replace("Tỉnh ", "")
                      .replace("TP. ", "")
                      .replace("TP ", "")
                      .replace("Thành phố ", "");

                    return (
                      <g key={`label-${label.id}`}>
                        {/* Small crisp center coordinates bullet */}
                        <circle
                          cx={label.x}
                          cy={label.y}
                          r={isSelected || isHovered ? "2.5" : "1.5"}
                          fill={isSelected ? "#1d4ed8" : isHovered ? "#2563eb" : "rgba(30, 41, 59, 0.6)"}
                        />
                        
                        {/* Dark readable text */}
                        <text
                          x={label.x}
                          y={label.y - 6}
                          textAnchor="middle"
                          className={`${textFill} text-[8.5px] tracking-tight pointer-events-none select-none drop-shadow-sm`}
                        >
                          {provinceShortName}
                        </text>
                      </g>
                    );
                  })}
                </g>
              </g>
            </svg>
          ) : (
            <div className="flex flex-col items-center gap-2 py-20">
              <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
              <p className="text-slate-500 text-xs font-semibold">Đang tải dữ liệu bản đồ Việt Nam...</p>
            </div>
          )}

          {/* Floating dynamic hover tooltip inside the relative canvas container */}
          {hoveredProvince && (
            <div 
              className="absolute bg-slate-900/95 text-white p-3 rounded-xl border border-slate-700 shadow-xl text-xs z-50 pointer-events-none min-w-[210px] backdrop-blur-md animate-fade-in"
              style={{ left: `${tooltipPos.x}px`, top: `${tooltipPos.y}px` }}
            >
              <div className="flex items-center justify-between border-b border-slate-800 pb-1.5 mb-1.5">
                <span className="font-bold text-white text-sm">{hoveredProvince.name}</span>
              </div>
              <div className="space-y-1 text-slate-300">
                <div className="flex justify-between">
                  <span>GRDP 2026 - 2030:</span>
                  <span className="font-bold text-blue-400">{hoveredProvince.grdpPeriodText}</span>
                </div>
                <div className="flex justify-between">
                  <span>Mục tiêu GRDP 2026:</span>
                  <span className="font-semibold text-amber-300">{hoveredProvince.grdp2026Text}</span>
                </div>
                <div className="flex justify-between">
                  <span>Thực hiện Q1/2026:</span>
                  <span className="font-semibold text-sky-300">{hoveredProvince.grdpQ1_2026Text}</span>
                </div>
                <div className="flex justify-between pt-1 border-t border-slate-800/60 mt-1 text-[10px] text-slate-400">
                  <span>GDP đầu người 2030:</span>
                  <span className="font-semibold text-slate-300">{hoveredProvince.perCapitaGdp2030Text}</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Selected details and controls */}
      {selectedProvince && (
        <motion.div 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-4 p-4 bg-blue-50/30 rounded-xl border border-blue-100/80 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3"
        >
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold text-blue-700 bg-blue-100/80 border border-blue-200 px-2 py-0.5 rounded-full">
                Đang chọn
              </span>
              <h3 className="font-bold text-slate-950 text-base">{selectedProvince.name}</h3>
            </div>
            <p className="text-xs text-slate-600 mt-1">
              Mục tiêu tăng trưởng GRDP bình quân giai đoạn 2026 - 2030 đạt <strong className="text-blue-700">{selectedProvince.grdpPeriodText}</strong>.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto">
            <button
              onClick={() => onToggleCompare(selectedProvince)}
              className={`flex-1 sm:flex-initial flex items-center justify-center gap-1.5 text-xs font-semibold px-3.5 py-2 rounded-lg transition-all duration-200 border ${
                selectedCompareList.some((p) => p.id === selectedProvince.id)
                  ? "bg-rose-50 border-rose-200 text-rose-700 hover:bg-rose-100"
                  : "bg-blue-600 border-blue-700 text-white hover:bg-blue-700 shadow-sm"
              }`}
            >
              {selectedCompareList.some((p) => p.id === selectedProvince.id) ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  Bỏ so sánh
                </>
              ) : (
                <>
                  <Info className="w-3.5 h-3.5" />
                  Thêm vào so sánh
                </>
              )}
            </button>
          </div>
        </motion.div>
      )}
    </div>
  );
}
