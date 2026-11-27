import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ChevronRight,
  Compass,
  Eye,
  EyeOff,
  HeartPulse,
  PanelLeft,
  RotateCcw,
  RotateCw,
  Search,
  SlidersHorizontal,
  Stethoscope,
  X,
} from 'lucide-react';
import { useAuroraHealth } from '../context/AuroraHealthContext';
import {
  ANATOMY_SYSTEMS,
  BODY_ORGANS,
  CAMERA_PRESETS,
  ORGAN_ORDER,
  type AnatomySystemId,
  type CameraPresetId,
  type OrganId,
} from '../data/bodyOrgans';
import {
  buildHumanBodyScene,
  type Body3DController,
  type CameraOrientationAngles,
  type ProjectedLabelPoint,
} from '../three/buildHumanBodyScene';

const CALLOUT_ORGANS: OrganId[] = [
  'brain',
  'lungs',
  'biceps',
  'liver',
  'stomach',
  'heart',
  'kidneys',
  'lymphatic',
  'femur',
];

type SystemVisibilityMap = Record<AnatomySystemId, boolean>;

const INITIAL_SYSTEMS: SystemVisibilityMap = {
  skeletal: true,
  muscular: true,
  nervous: true,
  cardiovascular: true,
  respiratory: true,
  digestive: true,
  lymphatic: true,
  integumentary: true,
};

const ANATOMY_DISCLAIMER =
  'Educational 3D anatomy explorer for general wellness awareness — not a medical diagnosis.';

export const Body3DView: React.FC = () => {
  const { setActiveTab, askAiDoctorTopic } = useAuroraHealth();
  const isHi = false;

  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const controllerRef = useRef<Body3DController | null>(null);

  // Direct-DOM refs for 30fps projected 3D callout labels & orientation cube (zero React re-render overhead)
  const svgOverlayRef = useRef<SVGSVGElement | null>(null);
  const lineRefs = useRef<Partial<Record<OrganId, SVGPolylineElement | null>>>({});
  const dotRefs = useRef<Partial<Record<OrganId, SVGCircleElement | null>>>({});
  const labelBtnRefs = useRef<Partial<Record<OrganId, HTMLButtonElement | null>>>({});
  const cubeRef = useRef<HTMLDivElement | null>(null);

  const [selectedOrgan, setSelectedOrgan] = useState<OrganId>('kidneys');
  const [hoveredOrgan, setHoveredOrgan] = useState<OrganId | null>(null);
  const [systems, setSystems] = useState<SystemVisibilityMap>(INITIAL_SYSTEMS);

  const [skinOpacity, setSkinOpacity] = useState(24);
  const [muscleOpacity, setMuscleOpacity] = useState(88);
  const [skeletalOpacity, setSkeletalOpacity] = useState(100);

  const [labelsVisible, setLabelsVisible] = useState(true);
  const [autoRotate, setAutoRotate] = useState(false);
  const [leftPanelOpen, setLeftPanelOpen] = useState(true);
  const [rightPanelOpen, setRightPanelOpen] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [webglError, setWebglError] = useState(false);

  const labelsVisibleRef = useRef(labelsVisible);
  labelsVisibleRef.current = labelsVisible;
  const leftPanelOpenRef = useRef(leftPanelOpen);
  leftPanelOpenRef.current = leftPanelOpen;
  const rightPanelOpenRef = useRef(rightPanelOpen);
  rightPanelOpenRef.current = rightPanelOpen;

  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const handleProjectLabels = (
      points: ProjectedLabelPoint[],
      viewWidth: number,
      viewHeight: number,
    ) => {
      const svg = svgOverlayRef.current;
      if (svg) {
        svg.setAttribute('viewBox', `0 0 ${viewWidth} ${viewHeight}`);
      }

      const showLabels = labelsVisibleRef.current && viewWidth >= 700;
      const leftGuard = leftPanelOpenRef.current ? 256 : 24;
      const rightGuard = rightPanelOpenRef.current ? viewWidth - 304 : viewWidth - 24;
      const centerX = viewWidth * 0.5;

      // Split visible callout points by left/right side to prevent vertical label overlap
      const leftSide: { id: OrganId; x: number; y: number; labelY: number }[] = [];
      const rightSide: { id: OrganId; x: number; y: number; labelY: number }[] = [];

      const activeIds = new Set<OrganId>();
      for (const pt of points) {
        if (!showLabels || !pt.visible) continue;
        if (!CALLOUT_ORGANS.includes(pt.organId)) continue;
        activeIds.add(pt.organId);

        const meta = BODY_ORGANS[pt.organId];
        const entry = { id: pt.organId, x: pt.x, y: pt.y, labelY: pt.y };
        if (meta.calloutSide === 'left') {
          leftSide.push(entry);
        } else {
          rightSide.push(entry);
        }
      }

      const resolveVerticalSpacing = (
        arr: { id: OrganId; x: number; y: number; labelY: number }[],
      ) => {
        arr.sort((a, b) => a.y - b.y);
        for (let i = 1; i < arr.length; i += 1) {
          if (arr[i].labelY - arr[i - 1].labelY < 28) {
            arr[i].labelY = arr[i - 1].labelY + 28;
          }
        }
      };

      resolveVerticalSpacing(leftSide);
      resolveVerticalSpacing(rightSide);

      for (const id of CALLOUT_ORGANS) {
        const line = lineRefs.current[id];
        const dot = dotRefs.current[id];
        const btn = labelBtnRefs.current[id];
        if (!activeIds.has(id)) {
          if (line) line.style.display = 'none';
          if (dot) dot.style.display = 'none';
          if (btn) btn.style.display = 'none';
        }
      }

      const applySide = (
        arr: { id: OrganId; x: number; y: number; labelY: number }[],
        isLeft: boolean,
      ) => {
        for (const item of arr) {
          const line = lineRefs.current[item.id];
          const dot = dotRefs.current[item.id];
          const btn = labelBtnRefs.current[item.id];
          if (!line || !dot || !btn) continue;

          const clampedY = Math.max(26, Math.min(viewHeight - 28, item.labelY));
          const anchorX = isLeft
            ? Math.max(leftGuard + 96, Math.min(item.x - 54, centerX - 155))
            : Math.min(rightGuard - 96, Math.max(item.x + 54, centerX + 155));

          const elbowX = isLeft ? anchorX + 18 : anchorX - 18;

          dot.style.display = 'block';
          dot.setAttribute('cx', item.x.toFixed(1));
          dot.setAttribute('cy', item.y.toFixed(1));

          line.style.display = 'block';
          line.setAttribute(
            'points',
            `${item.x.toFixed(1)},${item.y.toFixed(1)} ${elbowX.toFixed(1)},${clampedY.toFixed(1)} ${anchorX.toFixed(1)},${clampedY.toFixed(1)}`,
          );

          btn.style.display = 'inline-flex';
          btn.style.left = `${anchorX.toFixed(1)}px`;
          btn.style.top = `${clampedY.toFixed(1)}px`;
          btn.style.transform = isLeft
            ? 'translate(-100%, -50%)'
            : 'translate(0%, -50%)';
        }
      };

      applySide(leftSide, true);
      applySide(rightSide, false);
    };

    const handleCameraOrient = ({ azimuthDeg, polarDeg }: CameraOrientationAngles) => {
      if (!cubeRef.current) return;
      const rotX = polarDeg - 90;
      const rotY = -azimuthDeg;
      cubeRef.current.style.transform = `rotateX(${rotX.toFixed(1)}deg) rotateY(${rotY.toFixed(1)}deg)`;
    };

    try {
      const controller = buildHumanBodyScene(mount, {
        onSelectOrgan: (id) => {
          setSelectedOrgan(id);
          setRightPanelOpen(true);
        },
        onHoverOrgan: (id) => {
          setHoveredOrgan(id);
        },
        onProjectLabels: handleProjectLabels,
        onCameraOrient: handleCameraOrient,
        onContextLost: () => {
          setWebglError(true);
        },
        onContextRestored: () => {
          setWebglError(false);
        },
      });
      controllerRef.current = controller;
      setWebglError(false);
      return () => {
        controller.dispose();
        controllerRef.current = null;
      };
    } catch {
      setWebglError(true);
    }
  }, []);

  useEffect(() => {
    const onKeyDown = (ev: KeyboardEvent) => {
      if (
        ev.target instanceof HTMLInputElement ||
        ev.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (ev.key === 'h' || ev.key === 'H') {
        setLeftPanelOpen((prev) => {
          const next = !prev;
          setRightPanelOpen(next);
          return next;
        });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleToggleSystem = (systemId: AnatomySystemId) => {
    setSystems((prev) => {
      const nextVal = !prev[systemId];
      controllerRef.current?.setSystemVisible(systemId, nextVal);
      return { ...prev, [systemId]: nextVal };
    });
  };

  const handleOpacityChange = (
    layer: 'integumentary' | 'muscular' | 'skeletal',
    valuePct: number,
  ) => {
    if (layer === 'integumentary') setSkinOpacity(valuePct);
    if (layer === 'muscular') setMuscleOpacity(valuePct);
    if (layer === 'skeletal') setSkeletalOpacity(valuePct);
    controllerRef.current?.setLayerOpacity(layer, valuePct / 100);
  };

  const handleOrganPick = (id: OrganId, moveCamera = true) => {
    setSelectedOrgan(id);
    setRightPanelOpen(true);
    const sysId = BODY_ORGANS[id].systemId;
    if (!systems[sysId]) {
      setSystems((prev) => ({ ...prev, [sysId]: true }));
      controllerRef.current?.setSystemVisible(sysId, true);
    }
    controllerRef.current?.selectOrgan(id, moveCamera);
  };

  const handlePresetPick = (preset: CameraPresetId) => {
    controllerRef.current?.setCameraPreset(preset);
  };

  const handleToggleAutoRotate = () => {
    const next = !autoRotate;
    setAutoRotate(next);
    controllerRef.current?.setAutoRotate(next);
  };

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const organMatches = ORGAN_ORDER.map((id) => ({
      kind: 'organ' as const,
      id,
      title: isHi ? BODY_ORGANS[id].nameHi : BODY_ORGANS[id].nameEn,
      subtitle: isHi ? BODY_ORGANS[id].systemHi : BODY_ORGANS[id].systemEn,
      accentHex: BODY_ORGANS[id].accentHex,
    })).filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q) ||
        item.id.includes(q),
    );

    const sysMatches = ANATOMY_SYSTEMS.map((sys) => ({
      kind: 'system' as const,
      id: sys.id,
      title: isHi ? sys.labelHi : sys.labelEn,
      subtitle: isHi ? 'शारीरिक तंत्र टॉगल' : 'Anatomy System Layer',
      accentHex: sys.accentHex,
    })).filter(
      (item) => item.title.toLowerCase().includes(q) || item.id.includes(q),
    );

    return [...organMatches, ...sysMatches].slice(0, 8);
  }, [searchQuery, isHi]);

  const organ = BODY_ORGANS[selectedOrgan];
  const hoverInfo = hoveredOrgan ? BODY_ORGANS[hoveredOrgan] : null;
  const bothPanelsOpen = leftPanelOpen && rightPanelOpen;

  const renderLeftInspectorContent = () => (
    <div className="space-y-4">
      {/* 8 Symmetrical Anatomical System Toggles */}
      <div className="space-y-1.5">
        {ANATOMY_SYSTEMS.map((sys) => {
          const active = systems[sys.id];
          return (
            <button
              key={sys.id}
              type="button"
              role="switch"
              aria-checked={active}
              onClick={() => handleToggleSystem(sys.id)}
              className="w-full flex items-center justify-between gap-2 rounded-lg bg-[#0a120d] hover:bg-[#101c15] border border-[#1a2c21] px-2.5 py-2 text-left transition cursor-pointer"
            >
              <span className="flex items-center gap-2 min-w-0">
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: sys.accentHex }}
                />
                <span className="text-xs font-medium text-slate-100 truncate">
                  {isHi ? sys.labelHi : sys.labelEn}
                </span>
              </span>

              <span
                className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
                  active ? 'bg-emerald-500' : 'bg-[#1c2b22]'
                }`}
              >
                <span
                  className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition-transform ${
                    active ? 'translate-x-[18px]' : 'translate-x-1'
                  }`}
                />
              </span>
            </button>
          );
        })}
      </div>

      {/* 3 Layer Opacity Sliders (Skin, Muscular, Skeletal) */}
      <div className="pt-3 border-t border-[#18291f] space-y-3">
        <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
          <SlidersHorizontal className="w-3.5 h-3.5 text-emerald-400" />
          <span>{isHi ? 'परत पारदर्शिता' : 'Layer Opacity'}</span>
        </div>

        <label className="block space-y-1">
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-slate-300 font-medium">
              {isHi ? 'त्वचा (Integumentary)' : 'Skin (Integumentary)'}
            </span>
            <span className="text-emerald-400 font-semibold tabular-nums">
              {skinOpacity}%
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={90}
            value={skinOpacity}
            onChange={(e) =>
              handleOpacityChange('integumentary', Number(e.target.value))
            }
            className="w-full h-1.5 rounded-lg appearance-none bg-[#17281e] accent-emerald-400 cursor-pointer"
          />
        </label>

        <label className="block space-y-1">
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-slate-300 font-medium">
              {isHi ? 'मांसपेशी (Muscular)' : 'Muscular'}
            </span>
            <span className="text-emerald-400 font-semibold tabular-nums">
              {muscleOpacity}%
            </span>
          </div>
          <input
            type="range"
            min={10}
            max={100}
            value={muscleOpacity}
            onChange={(e) =>
              handleOpacityChange('muscular', Number(e.target.value))
            }
            className="w-full h-1.5 rounded-lg appearance-none bg-[#17281e] accent-emerald-400 cursor-pointer"
          />
        </label>

        <label className="block space-y-1">
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-slate-300 font-medium">
              {isHi ? 'कंकाल (Skeletal)' : 'Skeletal'}
            </span>
            <span className="text-emerald-400 font-semibold tabular-nums">
              {skeletalOpacity}%
            </span>
          </div>
          <input
            type="range"
            min={15}
            max={100}
            value={skeletalOpacity}
            onChange={(e) =>
              handleOpacityChange('skeletal', Number(e.target.value))
            }
            className="w-full h-1.5 rounded-lg appearance-none bg-[#17281e] accent-emerald-400 cursor-pointer"
          />
        </label>
      </div>
    </div>
  );

  const renderStructureInfoContent = () => (
    <div className="space-y-4">
      <div>
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">
            {isHi ? 'जानकारी (Info)' : 'Info'}
          </span>
          <span className="text-[11px] text-slate-400">
            {isHi ? organ.systemHi : organ.systemEn}
          </span>
        </div>
        <p className="text-xs text-slate-200 mt-1.5 leading-relaxed">
          {isHi ? organ.summaryHi : organ.summaryEn}
        </p>
      </div>

      <div className="space-y-1.5 pt-2.5 border-t border-[#18291f]">
        <h3 className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">
          {isHi ? 'यह कैसे काम करता है' : 'What It Does'}
        </h3>
        <ul className="space-y-1.5 text-xs text-slate-300">
          {(isHi ? organ.whatItDoesHi : organ.whatItDoesEn).map((line, idx) => (
            <li key={idx} className="flex items-start gap-2">
              <span className="text-emerald-400 font-bold">•</span>
              <span className="leading-relaxed">{line}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="space-y-1.5 pt-2.5 border-t border-[#18291f]">
        <h3 className="text-[11px] font-bold uppercase tracking-wider text-green-400">
          {isHi ? 'दैनिक सेहत देखभाल' : 'Daily Wellness Care'}
        </h3>
        <ul className="space-y-1.5 text-xs text-slate-300">
          {(isHi ? organ.wellnessTipsHi : organ.wellnessTipsEn).map(
            (line, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="text-green-400 font-bold">✓</span>
                <span className="leading-relaxed">{line}</span>
              </li>
            ),
          )}
        </ul>
      </div>

      {/* Quick Structure Switcher */}
      <div className="pt-2.5 border-t border-[#18291f] space-y-1.5">
        <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-400">
          {isHi ? 'अंग बदलें' : 'Select Structure'}
        </span>
        <div className="flex flex-wrap gap-1.5">
          {ORGAN_ORDER.map((id) => {
            const item = BODY_ORGANS[id];
            const active = selectedOrgan === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => handleOrganPick(id, true)}
                className={`rounded-md px-2 py-1 text-[11px] font-medium border transition cursor-pointer ${
                  active
                    ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                    : 'bg-[#0a120d] border-[#1a2c21] text-slate-300 hover:border-emerald-500/40 hover:text-white'
                }`}
              >
                {isHi ? item.labelHi : item.labelEn}
              </button>
            );
          })}
        </div>
      </div>

      <div className="pt-2.5 border-t border-[#18291f] space-y-2.5">
        <button
          type="button"
          onClick={() => askAiDoctorTopic(organ.aiPromptEn)}
          className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl aurora-cta py-2.5 px-3 text-xs font-bold cursor-pointer"
        >
          <Stethoscope className="w-4 h-4 shrink-0" />
          <span className="truncate">
            Ask AI Doctor: {organ.labelEn}
          </span>
        </button>

        <p className="text-[10px] text-slate-400 leading-relaxed">
          {ANATOMY_DISCLAIMER}
        </p>
      </div>
    </div>
  );

  return (
    <div className="max-w-[1440px] mx-auto px-3 sm:px-5 lg:px-6 py-4 space-y-4">
      {/* Unified Clinical Studio Container */}
      <section className="rounded-2xl border border-[#18291f] bg-[#050806] overflow-hidden shadow-2xl">
        {/* Top Studio Bar */}
        <header className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 bg-[#080d0a] border-b border-[#18291f]">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('home')}
              title="Back to Home"
              className="inline-flex items-center gap-1.5 h-9 px-2.5 rounded-lg border border-[#1c2e23] bg-[#0c140f] hover:bg-[#132018] text-xs font-semibold text-slate-200 transition cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span className="hidden sm:inline">Back</span>
            </button>
            <button
              type="button"
              onClick={() => setLeftPanelOpen((prev) => !prev)}
              title={isHi ? 'बायां पैनल टॉगल करें' : 'Toggle Anatomy Layers'}
              className={`inline-flex items-center justify-center w-9 h-9 rounded-lg border transition cursor-pointer ${
                leftPanelOpen
                  ? 'bg-[#102116] border-emerald-500/45 text-emerald-300'
                  : 'bg-[#0c140f] border-[#1c2e23] text-slate-300 hover:text-white'
              }`}
            >
              <PanelLeft className="w-4 h-4" />
            </button>
            <div>
              <h1 className="text-base sm:text-lg font-bold text-slate-100 leading-tight">
                {isHi ? 'एनाटॉमी एक्सप्लोरर (3D)' : 'Anatomy Explorer'}
              </h1>
            </div>
          </div>

          {/* Center Search Input */}
          <div className="relative flex-1 min-w-[200px] max-w-md order-3 sm:order-2 w-full sm:w-auto">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onFocus={() => setSearchFocused(true)}
              onBlur={() => {
                window.setTimeout(() => setSearchFocused(false), 160);
              }}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                isHi
                  ? 'अंग या तंत्र खोजें (जैसे Heart, Femur)...'
                  : 'Search structures or systems...'
              }
              className="w-full rounded-lg border border-[#1c2e23] bg-[#0b120e] pl-9 pr-8 py-1.5 text-xs sm:text-sm text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-emerald-500"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
                aria-label="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}

            {searchFocused && searchQuery.trim().length > 0 && (
              <div className="absolute left-0 right-0 top-full mt-1.5 z-40 rounded-xl border border-[#1f3527] bg-[#080e0a] shadow-2xl overflow-hidden">
                {searchResults.length === 0 ? (
                  <p className="px-3.5 py-2.5 text-xs text-slate-400">
                    {isHi ? 'कोई संरचना नहीं मिली' : 'No matching structure found'}
                  </p>
                ) : (
                  <ul className="divide-y divide-[#15241b]">
                    {searchResults.map((res) => (
                      <li key={`${res.kind}-${res.id}`}>
                        <button
                          type="button"
                          onMouseDown={(ev) => {
                            ev.preventDefault();
                            if (res.kind === 'organ') {
                              handleOrganPick(res.id as OrganId, true);
                            } else {
                              handleToggleSystem(res.id as AnatomySystemId);
                            }
                            setSearchQuery('');
                            setSearchFocused(false);
                          }}
                          className="w-full flex items-center justify-between gap-2 px-3.5 py-2 text-left hover:bg-[#111e16] transition cursor-pointer"
                        >
                          <span className="flex items-center gap-2.5 min-w-0">
                            <span
                              className="w-2.5 h-2.5 rounded-full shrink-0"
                              style={{ backgroundColor: res.accentHex }}
                            />
                            <span className="min-w-0">
                              <span className="block text-xs font-semibold text-slate-100 truncate">
                                {res.title}
                              </span>
                              <span className="block text-[10px] text-slate-400 truncate">
                                {res.subtitle}
                              </span>
                            </span>
                          </span>
                          <ChevronRight className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>

          {/* Right Quick Actions */}
          <div className="flex items-center gap-1.5 order-2 sm:order-3">
            <button
              type="button"
              onClick={() => setLabelsVisible((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                labelsVisible
                  ? 'bg-emerald-500/15 border-emerald-500/45 text-emerald-300'
                  : 'bg-[#0b120e] border-[#1c2e23] text-slate-300 hover:text-white'
              }`}
            >
              {labelsVisible ? (
                <Eye className="w-3.5 h-3.5" />
              ) : (
                <EyeOff className="w-3.5 h-3.5" />
              )}
              <span className="hidden md:inline">
                {isHi ? 'लेबल' : 'Labels'}
              </span>
            </button>

            <button
              type="button"
              onClick={handleToggleAutoRotate}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                autoRotate
                  ? 'bg-emerald-500/15 border-emerald-500/45 text-emerald-300'
                  : 'bg-[#0b120e] border-[#1c2e23] text-slate-300 hover:text-white'
              }`}
            >
              <RotateCw className="w-3.5 h-3.5" />
              <span className="hidden md:inline">
                {isHi ? 'घुमाएं' : 'Spin'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => handlePresetPick('full')}
              title={isHi ? 'व्यू रीसेट करें' : 'Reset Camera View'}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#1c2e23] bg-[#0b120e] hover:bg-[#132018] px-2.5 py-1.5 text-xs font-semibold text-slate-200 transition cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden md:inline">
                {isHi ? 'रीसेट' : 'Reset'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                const next = !bothPanelsOpen;
                setLeftPanelOpen(next);
                setRightPanelOpen(next);
              }}
              title={isHi ? 'पैनल दिखाएं/छिपाएं (H)' : 'Toggle Panels (H)'}
              className="hidden lg:inline-flex items-center gap-1.5 rounded-lg border border-[#1c2e23] bg-[#0b120e] hover:bg-[#132018] px-2.5 py-1.5 text-xs font-semibold text-slate-200 transition cursor-pointer"
            >
              <Compass className="w-3.5 h-3.5 text-emerald-400" />
              <span>{bothPanelsOpen ? (isHi ? 'फोकस' : 'Focus') : isHi ? 'पैनल' : 'Panels'}</span>
            </button>
          </div>
        </header>

        {/* Studio Viewport Area */}
        <div className="relative w-full h-[520px] sm:h-[600px] lg:h-[calc(100vh-145px)] min-h-[540px] max-h-[820px] bg-[#040705] overflow-hidden">
          {webglError ? (
            <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center space-y-3 bg-[#050806]">
              <HeartPulse className="w-10 h-10 text-emerald-400" />
              <p className="text-sm font-semibold text-slate-100">
                {isHi
                  ? 'इस ब्राउज़र में 3D दृश्य उपलब्ध नहीं हो सका'
                  : '3D WebGL view is temporarily unavailable'}
              </p>
              <p className="text-xs text-slate-400 max-w-sm">
                {isHi
                  ? 'आप नीचे दिए गए अंग और तंत्र कार्ड से पूरी जानकारी देख सकते हैं।'
                  : 'You can still explore all organs and systems using the info cards below.'}
              </p>
            </div>
          ) : (
            <div ref={canvasMountRef} className="w-full h-full" />
          )}

          {/* Live Hover Indicator (only shown when hovering an organ, positioned cleanly top-center) */}
          {hoverInfo && (
            <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 z-20 rounded-lg border border-[#1f3527] bg-[#080e0a] px-3 py-1.5 text-xs shadow-lg flex items-center gap-2">
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: hoverInfo.accentHex }}
              />
              <span className="font-semibold text-slate-100">
                {isHi ? hoverInfo.nameHi : hoverInfo.nameEn}
              </span>
              <span className="text-slate-400">
                · {isHi ? hoverInfo.systemHi : hoverInfo.systemEn}
              </span>
            </div>
          )}

          {/* Direct-DOM SVG Leader Lines + Clickable Callout Labels (Desktop/Tablet >= 700px) */}
          <svg
            ref={svgOverlayRef}
            className="pointer-events-none absolute inset-0 w-full h-full z-10"
          >
            {CALLOUT_ORGANS.map((id) => {
              const isSelected = selectedOrgan === id;
              return (
                <g key={id}>
                  <polyline
                    ref={(el) => {
                      lineRefs.current[id] = el;
                    }}
                    fill="none"
                    stroke={isSelected ? '#4ade80' : 'rgba(220, 252, 231, 0.78)'}
                    strokeWidth={isSelected ? 1.8 : 1.15}
                    style={{ display: 'none' }}
                  />
                  <circle
                    ref={(el) => {
                      dotRefs.current[id] = el;
                    }}
                    r={isSelected ? 3.5 : 2.5}
                    fill={isSelected ? '#4ade80' : '#f0fdf4'}
                    style={{ display: 'none' }}
                  />
                </g>
              );
            })}
          </svg>

          <div className="pointer-events-none absolute inset-0 z-10">
            {CALLOUT_ORGANS.map((id) => {
              const item = BODY_ORGANS[id];
              const isSelected = selectedOrgan === id;
              return (
                <button
                  key={id}
                  ref={(el) => {
                    labelBtnRefs.current[id] = el;
                  }}
                  type="button"
                  onClick={() => handleOrganPick(id, false)}
                  style={{ display: 'none' }}
                  className={`pointer-events-auto absolute px-2 py-0.5 rounded-md text-xs font-medium tracking-wide transition-colors cursor-pointer whitespace-nowrap ${
                    isSelected
                      ? 'bg-[#0a1d11] border border-emerald-400 text-emerald-200 shadow-md'
                      : 'bg-[#070c09]/85 border border-transparent text-slate-100 hover:text-emerald-300 hover:border-[#1e3526]'
                  }`}
                >
                  {isHi ? item.labelHi : item.labelEn}
                </button>
              );
            })}
          </div>

          {/* Left Floating Panel: Anatomy Explorer Toggles + 3 Opacity Sliders (Desktop lg+) */}
          {leftPanelOpen && (
            <aside className="hidden lg:flex flex-col absolute top-3.5 left-3.5 bottom-3.5 w-60 z-20 rounded-xl border border-[#1a2c21] bg-[#070c09]/96 shadow-2xl overflow-hidden">
              <div className="flex items-center justify-between px-3.5 py-2.5 border-b border-[#15241b]">
                <span className="text-xs font-bold text-slate-100 tracking-wide">
                  {isHi ? 'शरीर तंत्र' : 'Anatomy Explorer'}
                </span>
                <button
                  type="button"
                  onClick={() => setLeftPanelOpen(false)}
                  aria-label="Close Anatomy Explorer panel"
                  className="text-slate-400 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto p-3">
                {renderLeftInspectorContent()}
              </div>
            </aside>
          )}

          {/* Right Floating Panel: Structure Info (Desktop lg+) */}
          {rightPanelOpen ? (
            <aside className="hidden lg:flex flex-col absolute top-3.5 right-3.5 max-h-[calc(100%-7.5rem)] w-72 z-20 rounded-xl border border-[#1a2c21] bg-[#070c09]/96 shadow-2xl overflow-hidden">
              <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 border-b border-[#15241b]">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: organ.accentHex }}
                  />
                  <span className="text-xs font-bold text-slate-100 truncate">
                    {isHi ? `संरचना: ${organ.labelHi}` : `Structure: ${organ.nameEn}`}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setRightPanelOpen(false)}
                  aria-label="Close Structure Info panel"
                  className="text-slate-400 hover:text-white cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto p-3.5">
                {renderStructureInfoContent()}
              </div>
            </aside>
          ) : (
            <button
              type="button"
              onClick={() => setRightPanelOpen(true)}
              className="hidden lg:inline-flex items-center gap-2 absolute top-3.5 right-3.5 z-20 rounded-xl border border-[#1a2c21] bg-[#070c09]/96 px-3 py-2 text-xs font-semibold text-slate-100 hover:border-emerald-500/60 shadow-lg cursor-pointer"
            >
              <span
                className="w-2 h-2 rounded-full"
                style={{ backgroundColor: organ.accentHex }}
              />
              <span>{isHi ? organ.labelHi : `Structure: ${organ.labelEn}`}</span>
            </button>
          )}

          {/* Bottom-Right Interactive 3D Orientation Cube Gizmo */}
          <div
            className="hidden sm:flex flex-col items-center gap-1.5 absolute bottom-4 right-4 z-20 select-none"
            style={{ perspective: '420px' }}
          >
            <div
              ref={cubeRef}
              className="relative w-14 h-14 transition-transform duration-75"
              style={{
                transformStyle: 'preserve-3d',
                transform: 'rotateX(-4deg) rotateY(-2deg)',
              }}
            >
              {/* Front */}
              <button
                type="button"
                onClick={() => handlePresetPick('full')}
                title={isHi ? 'सामने से देखें' : 'Front View'}
                className="absolute inset-0 flex items-center justify-center text-[11px] font-bold text-emerald-200 border border-emerald-400/50 bg-[#0b1b11]/90 hover:bg-emerald-500/35 cursor-pointer"
                style={{ transform: 'translateZ(28px)' }}
              >
                F
              </button>
              {/* Back */}
              <button
                type="button"
                onClick={() => handlePresetPick('back')}
                title={isHi ? 'पीछे से देखें' : 'Back View'}
                className="absolute inset-0 flex items-center justify-center text-[11px] font-bold text-slate-300 border border-[#233c2c] bg-[#08120c]/90 hover:bg-emerald-500/35 cursor-pointer"
                style={{ transform: 'rotateY(180deg) translateZ(28px)' }}
              >
                B
              </button>
              {/* Right */}
              <button
                type="button"
                onClick={() => handlePresetPick('left')}
                title={isHi ? 'बायां पक्ष' : 'Left Side View'}
                className="absolute inset-0 flex items-center justify-center text-[11px] font-bold text-slate-300 border border-[#233c2c] bg-[#08120c]/90 hover:bg-emerald-500/35 cursor-pointer"
                style={{ transform: 'rotateY(90deg) translateZ(28px)' }}
              >
                L
              </button>
              {/* Left */}
              <button
                type="button"
                onClick={() => handlePresetPick('right')}
                title={isHi ? 'दायां पक्ष' : 'Right Side View'}
                className="absolute inset-0 flex items-center justify-center text-[11px] font-bold text-slate-300 border border-[#233c2c] bg-[#08120c]/90 hover:bg-emerald-500/35 cursor-pointer"
                style={{ transform: 'rotateY(-90deg) translateZ(28px)' }}
              >
                R
              </button>
              {/* Top */}
              <button
                type="button"
                onClick={() => handlePresetPick('top')}
                title={isHi ? 'ऊपर से देखें' : 'Top View'}
                className="absolute inset-0 flex items-center justify-center text-[11px] font-bold text-slate-300 border border-[#233c2c] bg-[#0c1a11]/90 hover:bg-emerald-500/35 cursor-pointer"
                style={{ transform: 'rotateX(90deg) translateZ(28px)' }}
              >
                T
              </button>
              {/* Bottom */}
              <div
                className="absolute inset-0 border border-[#1a2c21] bg-[#050907]/90 pointer-events-none"
                style={{ transform: 'rotateX(-90deg) translateZ(28px)' }}
              />
            </div>

            <div className="flex items-center gap-1 text-[10px] text-slate-400">
              {(['full', 'head', 'chest', 'abdomen', 'legs'] as CameraPresetId[]).map(
                (presetId) => (
                  <button
                    key={presetId}
                    type="button"
                    onClick={() => handlePresetPick(presetId)}
                    className="rounded px-1.5 py-0.5 bg-[#080e0a] border border-[#1a2c21] hover:border-emerald-500/50 hover:text-emerald-200 cursor-pointer"
                  >
                    {isHi
                      ? CAMERA_PRESETS[presetId].labelHi
                      : CAMERA_PRESETS[presetId].labelEn}
                  </button>
                ),
              )}
            </div>
          </div>

          {/* Mobile Compact Structure Banner at Bottom-Left */}
          <div className="lg:hidden absolute bottom-3 left-3 right-3 sm:right-auto z-20 rounded-xl border border-[#1a2c21] bg-[#070c09]/96 px-3 py-2 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: organ.accentHex }}
              />
              <span className="text-xs font-bold text-slate-100 truncate">
                {isHi ? organ.nameHi : organ.nameEn}
              </span>
            </div>
            <span className="text-[11px] text-slate-400 shrink-0">
              {isHi ? 'ड्रैग करें · क्लिक करें' : 'Drag · Tap organ'}
            </span>
          </div>
        </div>
      </section>

      {/* Mobile / Tablet (< lg) Stacked Panels */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 lg:hidden">
        <div className="rounded-2xl border border-[#18291f] bg-[#070c09] p-4 space-y-3">
          <h2 className="text-sm font-bold text-slate-100">
            {isHi ? 'शरीर तंत्र और परतें' : 'Anatomy Systems & Opacity'}
          </h2>
          {renderLeftInspectorContent()}
        </div>

        <div className="rounded-2xl border border-[#18291f] bg-[#070c09] p-4 space-y-3">
          <div className="flex items-center gap-2">
            <span
              className="w-2.5 h-2.5 rounded-full shrink-0"
              style={{ backgroundColor: organ.accentHex }}
            />
            <h2 className="text-sm font-bold text-slate-100">
              {isHi ? `संरचना: ${organ.nameHi}` : `Structure: ${organ.nameEn}`}
            </h2>
          </div>
          {renderStructureInfoContent()}
        </div>
      </div>
    </div>
  );
};
