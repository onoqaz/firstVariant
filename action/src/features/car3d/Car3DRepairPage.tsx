import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Activity,
  ArrowLeftRight,
  Battery,
  Box,
  CheckCircle2,
  Cpu,
  Eye,
  Fan,
  Flame,
  Hand,
  HelpCircle,
  KeyRound,
  Lightbulb,
  Moon,
  RotateCcw,
  Search,
  ShieldAlert,
  Sparkles,
  Thermometer,
  Volume2,
  VolumeX,
  Wrench,
  Zap,
} from 'lucide-react';
import { useProgress } from '../../store/useProgressStore';
import { CarScene3D } from './CarScene3D';
import { CarSoundEngine } from './soundEngine';
import {
  REPAIR_MISSIONS,
  TEST_POINTS,
  measureMultimeter,
  solveCarCircuit,
  type CameraPreset,
  type CarHardwareState,
  type ComponentId,
  type ConnectorId,
  type FuseId,
  type IgnitionMode,
  type MissionId,
  type MultimeterMode,
  type RelayId,
  type TestPointId,
  type ToolMode,
} from './circuitEngine';

const CAMERA_BUTTONS: { id: CameraPreset; label: string }[] = [
  { id: 'overview', label: 'Весь авто' },
  { id: 'engine', label: 'Подкапотка' },
  { id: 'fusebox', label: 'Преды / Реле' },
  { id: 'battery', label: 'АКБ и массы' },
  { id: 'fan', label: 'Вентилятор' },
  { id: 'cabin', label: 'Салон / Бак' },
];

const QUICK_COMPONENTS: { id: ComponentId; label: string }[] = [
  { id: 'BATTERY', label: 'АКБ' },
  { id: 'GND_CHASSIS', label: 'Масса кузова' },
  { id: 'GND_ENGINE', label: 'Масса ДВС' },
  { id: 'F1_MAIN', label: 'F1 ЭБУ' },
  { id: 'F2_FAN', label: 'F2 Вент.' },
  { id: 'F3_FUEL', label: 'F3 Насос' },
  { id: 'F4_BCM', label: 'F4 BCM' },
  { id: 'K1_EFI', label: 'Реле K1' },
  { id: 'K2_FAN', label: 'Реле K2' },
  { id: 'FAN_CONN', label: 'Фишка вент.' },
  { id: 'ECU', label: 'ЭБУ' },
  { id: 'BCM', label: 'BCM салона' },
  { id: 'FUEL_PUMP', label: 'Бензонасос' },
];

const FUSE_IDS: FuseId[] = ['F1_MAIN', 'F2_FAN', 'F3_FUEL', 'F4_BCM'];
const RELAY_IDS: RelayId[] = ['K1_EFI', 'K2_FAN'];

function cloneState(s: CarHardwareState): CarHardwareState {
  return JSON.parse(JSON.stringify(s)) as CarHardwareState;
}

export const Car3DRepairPage: React.FC<{ initialMission?: MissionId }> = ({ initialMission }) => {
  const { state: progress, completeMission } = useProgress();
  const [searchParams] = useSearchParams();

  const initialMissionId = useMemo<MissionId>(() => {
    if (initialMission && REPAIR_MISSIONS.some((m) => m.id === initialMission)) return initialMission;
    const param = searchParams.get('mission') as MissionId | null;
    if (param && REPAIR_MISSIONS.some((m) => m.id === param)) return param;
    return 'm1-engine-ground';
  }, [initialMission, searchParams]);

  const [missionId, setMissionId] = useState<MissionId>(initialMissionId);
  const currentMission = useMemo(
    () => REPAIR_MISSIONS.find((m) => m.id === missionId) ?? REPAIR_MISSIONS[0],
    [missionId]
  );

  const [hwState, setHwState] = useState<CarHardwareState>(() => cloneState(currentMission.initialState));
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>(currentMission.defaultCamera);
  const [cameraTrigger, setCameraTrigger] = useState(0);
  const [toolMode, setToolMode] = useState<ToolMode>('hand');
  const [mmMode, setMmMode] = useState<MultimeterMode>(initialMissionId === 'm4-parasitic-bcm' ? 'mVDC' : 'VDC');
  const [redProbe, setRedProbe] = useState<TestPointId>('TP_BAT_POS');
  const [blackProbe, setBlackProbe] = useState<TestPointId>('TP_BAT_NEG');
  const [selectedComponent, setSelectedComponent] = useState<ComponentId | null>(null);
  const [hoverLabel, setHoverLabel] = useState<string | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [revealedMap, setRevealedMap] = useState<Partial<Record<ComponentId, boolean>>>({});
  const [verifyBanner, setVerifyBanner] = useState<{ solved: boolean; items: { text: string; ok: boolean }[] } | null>(
    null
  );

  const soundRef = useRef<CarSoundEngine | null>(null);
  useEffect(() => {
    const engine = new CarSoundEngine();
    soundRef.current = engine;
    return () => {
      engine.dispose();
      soundRef.current = null;
    };
  }, []);

  const solution = useMemo(() => solveCarCircuit(hwState), [hwState]);
  const mmReading = useMemo(
    () => measureMultimeter(hwState, solution, mmMode, redProbe, blackProbe),
    [hwState, solution, mmMode, redProbe, blackProbe]
  );

  // Sync audio loop with live mechanical/electrical engine state
  useEffect(() => {
    soundRef.current?.updateLoop({
      enabled: soundEnabled,
      starterActive: solution.starterActive,
      starterRpm: solution.starterRpm,
      engineRunning: solution.engineRunning,
      fanRunning: solution.fanRunning,
    });
  }, [
    soundEnabled,
    solution.starterActive,
    solution.starterRpm,
    solution.engineRunning,
    solution.fanRunning,
  ]);

  // Thermal camera automatically reveals hot fault components (> 1.5 W)
  useEffect(() => {
    if (!hwState.thermalMode) return;
    setRevealedMap((prev) => {
      const next = { ...prev };
      let changed = false;
      (Object.keys(solution.hotspots) as ComponentId[]).forEach((cid) => {
        if ((solution.hotspots[cid] ?? 0) >= 1.5 && !next[cid]) {
          next[cid] = true;
          changed = true;
        }
      });
      return changed ? next : prev;
    });
  }, [hwState.thermalMode, solution.hotspots]);

  const revealComponent = (cid: ComponentId) => {
    setRevealedMap((prev) => (prev[cid] ? prev : { ...prev, [cid]: true }));
  };

  // Auto-catch from START into RUN if starter cranks fast enough + ECU + Fuel pump alive
  useEffect(() => {
    if (hwState.ignition !== 'START') return;
    if (!solution.engineRunning) return;
    const timer = window.setTimeout(() => {
      setHwState((prev) => (prev.ignition === 'START' ? { ...prev, ignition: 'RUN' } : prev));
    }, 650);
    return () => window.clearTimeout(timer);
  }, [hwState.ignition, solution.engineRunning]);

  const selectMission = (id: MissionId) => {
    const m = REPAIR_MISSIONS.find((item) => item.id === id) ?? REPAIR_MISSIONS[0];
    setMissionId(id);
    setHwState(cloneState(m.initialState));
    setCameraPreset(m.defaultCamera);
    setCameraTrigger((c) => c + 1);
    setVerifyBanner(null);
    setShowHint(false);
    setRevealedMap({});
    setRedProbe('TP_BAT_POS');
    setBlackProbe('TP_BAT_NEG');
    setMmMode(id === 'm4-parasitic-bcm' ? 'mVDC' : 'VDC');
    setSelectedComponent(
      id === 'm1-engine-ground'
        ? 'GND_ENGINE'
        : id === 'm2-fuel-fuse'
          ? 'F3_FUEL'
          : id === 'm3-fan-corrosion'
            ? 'FAN_CONN'
            : id === 'm4-parasitic-bcm'
              ? 'F4_BCM'
              : id === 'm5-efi-relay'
                ? 'K1_EFI'
                : 'BATTERY'
    );
  };

  const resetCurrentMission = () => {
    setHwState(cloneState(currentMission.initialState));
    setVerifyBanner(null);
    setRevealedMap({});
  };

  const handleIgnition = (mode: IgnitionMode) => {
    soundRef.current?.playRelayClick();
    if (mode === 'IGN' && hwState.ignition === 'OFF' && !hwState.fuses.F3_FUEL.blown && hwState.fuses.F3_FUEL.inserted) {
      soundRef.current?.playFuelPumpPrime();
    }
    setHwState((prev) => ({
      ...prev,
      ignition: mode,
      sleepMode: mode === 'OFF' ? prev.sleepMode : false,
    }));
  };

  const handleVerifyRepair = () => {
    const check = currentMission.checkSolved(hwState, solution);
    setVerifyBanner({ solved: check.solved, items: check.checklist });
    if (check.solved && currentMission.id !== 'free') {
      soundRef.current?.playProbeBeep(true);
      completeMission(`car3d-${currentMission.id}`, currentMission.rewardXp);
    }
  };

  const handlePlaceProbe = (which: 'red' | 'black', tp: TestPointId) => {
    soundRef.current?.playProbeBeep(false);
    revealComponent(TEST_POINTS[tp].componentId);
    if (which === 'red') setRedProbe(tp);
    else setBlackProbe(tp);
  };

  const componentTestPoints = useMemo(
    () =>
      selectedComponent
        ? Object.values(TEST_POINTS).filter((tp) => tp.componentId === selectedComponent)
        : [],
    [selectedComponent]
  );

  const toggleFuseInserted = (fid: FuseId) => {
    setHwState((prev) => ({
      ...prev,
      fuses: {
        ...prev.fuses,
        [fid]: { ...prev.fuses[fid], inserted: !prev.fuses[fid].inserted },
      },
    }));
  };

  const replaceFuse = (fid: FuseId) => {
    setHwState((prev) => ({
      ...prev,
      fuses: {
        ...prev.fuses,
        [fid]: { ...prev.fuses[fid], inserted: true, blown: false },
      },
    }));
  };

  const toggleFuseFault = (fid: FuseId) => {
    setHwState((prev) => ({
      ...prev,
      fuses: {
        ...prev.fuses,
        [fid]: { ...prev.fuses[fid], blown: !prev.fuses[fid].blown },
      },
    }));
  };

  const toggleRelayInserted = (rid: RelayId) => {
    setHwState((prev) => ({
      ...prev,
      relays: {
        ...prev.relays,
        [rid]: { ...prev.relays[rid], inserted: !prev.relays[rid].inserted },
      },
    }));
  };

  const replaceRelay = (rid: RelayId) => {
    setHwState((prev) => ({
      ...prev,
      relays: {
        ...prev.relays,
        [rid]: { ...prev.relays[rid], inserted: true, faultyContacts: false },
      },
    }));
  };

  const toggleRelayFault = (rid: RelayId) => {
    setHwState((prev) => ({
      ...prev,
      relays: {
        ...prev.relays,
        [rid]: { ...prev.relays[rid], faultyContacts: !prev.relays[rid].faultyContacts },
      },
    }));
  };

  const toggleConnector = (cid: ConnectorId) => {
    setHwState((prev) => ({
      ...prev,
      connectors: {
        ...prev.connectors,
        [cid]: { ...prev.connectors[cid], connected: !prev.connectors[cid].connected },
      },
    }));
  };

  const toggleConnectorOxide = (cid: ConnectorId) => {
    setHwState((prev) => ({
      ...prev,
      connectors: {
        ...prev.connectors,
        [cid]: { ...prev.connectors[cid], oxidized: !prev.connectors[cid].oxidized },
      },
    }));
  };

  const allTestPointsList = useMemo(() => Object.values(TEST_POINTS), []);

  return (
    <div className="space-y-5">
      {/* Header & Mission Selector */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 md:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-sky-500/15 text-sky-600 dark:text-sky-400 inline-flex items-center gap-1">
                <Box className="w-3.5 h-3.5" />
                Three.js + Решатель цепей
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Интерактивный 3D-автомобиль
              </span>
            </div>
            <h1 className="text-xl md:text-2xl font-black tracking-tight mt-1">
              3D-симулятор ремонта и диагностики автоэлектрики
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowHint((v) => !v)}
              className="px-3 py-2 rounded-xl text-xs font-bold border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1.5"
            >
              <HelpCircle className="w-4 h-4 text-amber-500" />
              Подсказка
            </button>
            <button
              type="button"
              onClick={resetCurrentMission}
              className="px-3 py-2 rounded-xl text-xs font-bold border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1.5"
            >
              <RotateCcw className="w-4 h-4" />
              Сбросить
            </button>
            {currentMission.id !== 'free' && (
              <button
                type="button"
                onClick={handleVerifyRepair}
                className="px-4 py-2 rounded-xl text-xs font-extrabold bg-emerald-500 hover:bg-emerald-600 text-white inline-flex items-center gap-1.5 shadow-sm"
              >
                <CheckCircle2 className="w-4 h-4" />
                Проверить ремонт (+{currentMission.rewardXp} XP)
              </button>
            )}
          </div>
        </div>

        {/* Mission Pills */}
        <div className="flex flex-wrap gap-2">
          {REPAIR_MISSIONS.map((m) => {
            const active = m.id === missionId;
            const solved = m.id !== 'free' && progress.completedMissions.includes(`car3d-${m.id}`);
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => selectMission(m.id)}
                className={`px-3 py-2 rounded-xl text-xs font-bold border transition-all inline-flex items-center gap-1.5 ${
                  active
                    ? 'border-sky-500 bg-sky-500/15 text-sky-600 dark:text-sky-300'
                    : solved
                      ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                      : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 hover:border-slate-400'
                }`}
              >
                {solved && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />}
                <span>{m.title}</span>
              </button>
            );
          })}
        </div>

        {/* Symptom & Verification */}
        <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 text-sm">
          <div className="font-bold text-slate-700 dark:text-slate-200">
            Жалоба / задача: <span className="font-normal">{currentMission.symptom}</span>
          </div>
          {showHint && (
            <div className="mt-2 pt-2 border-t border-slate-200 dark:border-slate-700 text-xs text-amber-600 dark:text-amber-300 flex items-start gap-1.5">
              <Sparkles className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{currentMission.hint}</span>
            </div>
          )}
          {verifyBanner && (
            <div
              className={`mt-3 p-3 rounded-xl border ${
                verifyBanner.solved
                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
                  : 'bg-rose-500/10 border-rose-500/40 text-rose-700 dark:text-rose-300'
              }`}
            >
              <div className="font-extrabold text-xs uppercase tracking-wider mb-1.5">
                {verifyBanner.solved
                  ? `Ремонт подтверждён! Начислено +${currentMission.rewardXp} XP`
                  : 'Неисправность ещё не устранена полностью:'}
              </div>
              <div className="space-y-1 text-xs">
                {verifyBanner.items.map((it) => (
                  <div key={it.text} className="flex items-center gap-1.5">
                    {it.ok ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    ) : (
                      <ShieldAlert className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                    )}
                    <span>{it.text}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Main 3D Viewport + Instrument Workbench */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT: 3D Scene */}
        <div className="lg:col-span-8 space-y-3">
          <div className="bg-slate-950 border border-slate-800 rounded-2xl overflow-hidden shadow-lg">
            {/* Top 3D Toolbar */}
            <div className="px-3 py-2.5 bg-slate-900/95 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5">
                {CAMERA_BUTTONS.map((cam) => (
                  <button
                    key={cam.id}
                    type="button"
                    onClick={() => {
                      setCameraPreset(cam.id);
                      setCameraTrigger((c) => c + 1);
                    }}
                    className={`px-2.5 py-1 rounded-lg text-[12px] font-bold transition-colors ${
                      cameraPreset === cam.id
                        ? 'bg-sky-500 text-white'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    {cam.label}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setHwState((p) => ({ ...p, xrayMode: !p.xrayMode }))}
                  className={`px-2.5 py-1 rounded-lg text-[12px] font-bold inline-flex items-center gap-1 ${
                    hwState.xrayMode ? 'bg-cyan-500 text-slate-950' : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  <Eye className="w-3.5 h-3.5" />
                  X-Ray
                </button>
                <button
                  type="button"
                  onClick={() => setHwState((p) => ({ ...p, thermalMode: !p.thermalMode }))}
                  className={`px-2.5 py-1 rounded-lg text-[12px] font-bold inline-flex items-center gap-1 ${
                    hwState.thermalMode ? 'bg-orange-500 text-white' : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  <Thermometer className="w-3.5 h-3.5" />
                  Тепловизор
                </button>
                <button
                  type="button"
                  onClick={() => setHwState((p) => ({ ...p, hoodOpen: !p.hoodOpen }))}
                  className={`px-2.5 py-1 rounded-lg text-[12px] font-bold ${
                    hwState.hoodOpen ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  Капот
                </button>
                <button
                  type="button"
                  onClick={() => setHwState((p) => ({ ...p, fuseLidOpen: !p.fuseLidOpen }))}
                  className={`px-2.5 py-1 rounded-lg text-[12px] font-bold ${
                    hwState.fuseLidOpen ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  Крышка предов
                </button>
                <button
                  type="button"
                  onClick={() => setHwState((p) => ({ ...p, showCurrentFlow: !p.showCurrentFlow }))}
                  className={`px-2.5 py-1 rounded-lg text-[12px] font-bold inline-flex items-center gap-1 ${
                    hwState.showCurrentFlow ? 'bg-yellow-400 text-slate-950' : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  <Zap className="w-3.5 h-3.5" />
                  Ток
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const next = !soundEnabled;
                    setSoundEnabled(next);
                    soundRef.current?.setEnabled(next);
                  }}
                  className={`px-2.5 py-1 rounded-lg text-[12px] font-bold inline-flex items-center gap-1 ${
                    soundEnabled ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40' : 'bg-slate-800 text-slate-400'
                  }`}
                  title="Синтез звука работы ДВС, стартера и реле"
                >
                  {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                  Звук
                </button>
              </div>
            </div>

            {/* 3D Canvas */}
            <div className="relative w-full h-[440px] lg:h-[560px]">
              <CarScene3D
                hwState={hwState}
                solution={solution}
                cameraPreset={cameraPreset}
                cameraTrigger={cameraTrigger}
                toolMode={toolMode}
                redProbe={redProbe}
                blackProbe={blackProbe}
                selectedComponent={selectedComponent}
                onSelectComponent={setSelectedComponent}
                onPlaceProbe={handlePlaceProbe}
                onHoverChange={setHoverLabel}
              />

              {/* Hover status overlay */}
              <div className="pointer-events-none absolute top-3 left-3 flex flex-col gap-1.5">
                <div className="px-2.5 py-1 rounded-lg bg-slate-900/85 border border-slate-700 text-[12px] text-slate-200 font-semibold backdrop-blur-sm">
                  {hoverLabel ?? 'Крути сцену мышкой · Кликни по узлу или жёлтой точке замера'}
                </div>
              </div>

              {/* Tool Mode Dock inside viewport */}
              <div className="absolute bottom-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
                <div className="pointer-events-auto flex flex-wrap gap-1.5 bg-slate-900/90 border border-slate-700 p-1.5 rounded-xl backdrop-blur-sm">
                  <button
                    type="button"
                    onClick={() => setToolMode('hand')}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 ${
                      toolMode === 'hand' ? 'bg-sky-500 text-white' : 'text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    <Hand className="w-3.5 h-3.5" />
                    Рука / Выбор узла
                  </button>
                  <button
                    type="button"
                    onClick={() => setToolMode('probe-red')}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 ${
                      toolMode === 'probe-red' ? 'bg-rose-500 text-white' : 'text-rose-400 hover:bg-slate-800'
                    }`}
                  >
                    <span className="w-2.5 h-2.5 rounded-full bg-rose-400 border border-white" />
                    Красный щуп (+)
                  </button>
                  <button
                    type="button"
                    onClick={() => setToolMode('probe-black')}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 ${
                      toolMode === 'probe-black' ? 'bg-slate-600 text-white' : 'text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    <span className="w-2.5 h-2.5 rounded-full bg-slate-900 border border-slate-300" />
                    Чёрный щуп (COM)
                  </button>
                </div>

                {/* Live Mini Dash */}
                <div className="pointer-events-auto flex items-center gap-2.5 px-3 py-1.5 rounded-xl bg-slate-900/90 border border-slate-700 text-[12px] font-bold text-slate-200 backdrop-blur-sm">
                  <span className={solution.engineRunning ? 'text-emerald-400' : 'text-slate-400'}>
                    {solution.engineRpm} об/мин
                  </span>
                  <span className={solution.dashCheckLamp ? 'text-amber-400' : 'text-slate-600'}>CHECK</span>
                  <span className={solution.dashBatteryLamp ? 'text-rose-400' : 'text-slate-600'}>АКБ</span>
                  <span className={solution.fanRunning ? 'text-cyan-400' : 'text-slate-600'}>ВЕНТ</span>
                  <span className="text-yellow-300">
                    {solution.currents.batteryTotalA < 1
                      ? `${Math.round(solution.currents.batteryTotalA * 1000)} мА`
                      : `${solution.currents.batteryTotalA.toFixed(1)} А`}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Quick Component Strip */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3">
            <div className="text-[12px] font-bold uppercase tracking-wider text-slate-400 mb-2">
              Быстрый выбор узла в 3D (для осмотра, ремонта или пинов)
            </div>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_COMPONENTS.map((qc) => (
                <button
                  key={qc.id}
                  type="button"
                  onClick={() => setSelectedComponent(qc.id)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition-colors ${
                    selectedComponent === qc.id
                      ? 'border-sky-500 bg-sky-500/15 text-sky-600 dark:text-sky-300'
                      : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 hover:border-slate-400'
                  }`}
                >
                  {qc.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* RIGHT: Multimeter + Ignition + Component Repair Inspector */}
        <div className="lg:col-span-4 space-y-4">
          {/* 1. Digital Multimeter */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="font-extrabold text-sm flex items-center gap-1.5">
                <Activity className="w-4 h-4 text-amber-500" />
                Мультиметр True RMS
              </div>
              <div className="flex gap-1">
                {(['VDC', 'mVDC', 'OHM', 'AMP'] as MultimeterMode[]).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMmMode(m)}
                    className={`px-2 py-1 rounded-lg text-[12px] font-extrabold ${
                      mmMode === m
                        ? 'bg-amber-500 text-slate-950'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {m === 'VDC' ? 'V' : m === 'mVDC' ? 'mV' : m === 'OHM' ? 'Ω' : 'A'}
                  </button>
                ))}
              </div>
            </div>

            {/* LCD Screen */}
            <div className="rounded-xl bg-[#1a2e22] border-2 border-slate-700 p-3 font-mono text-right shadow-inner">
              <div className="flex items-center justify-between text-[12px] text-emerald-300/80 mb-1">
                <span>
                  {mmMode === 'VDC'
                    ? 'ПОСТ. НАПРЯЖЕНИЕ DC'
                    : mmMode === 'mVDC'
                      ? 'МИЛЛИВОЛЬТЫ ΔU (УТЕЧКА)'
                      : mmMode === 'OHM'
                        ? 'СОПРОТИВЛЕНИЕ Ω'
                        : 'ТОКОВЫЕ КЛЕЩИ DC'}
                </span>
                <span>AUTO</span>
              </div>
              <div className="text-3xl font-black tracking-tight text-emerald-300">
                {mmReading.text}{' '}
                <span className="text-base font-bold text-emerald-400">{mmReading.unit}</span>
              </div>
              {mmReading.warning && (
                <div className="mt-1.5 text-[12px] text-rose-300 text-left font-sans font-semibold">
                  {mmReading.warning}
                </div>
              )}
            </div>

            {/* Probe Selectors */}
            <div className="grid grid-cols-1 gap-2 text-xs">
              <div>
                <label className="block text-[12px] font-bold text-rose-500 mb-1">
                  Красный щуп (+)
                </label>
                <select
                  value={redProbe}
                  onChange={(e) => setRedProbe(e.target.value as TestPointId)}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-1.5 text-xs font-semibold"
                >
                  {allTestPointsList.map((tp) => (
                    <option key={tp.id} value={tp.id}>
                      {tp.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[12px] font-bold text-slate-500 dark:text-slate-400 mb-1">
                  Чёрный щуп (COM)
                </label>
                <select
                  value={blackProbe}
                  onChange={(e) => setBlackProbe(e.target.value as TestPointId)}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-1.5 text-xs font-semibold"
                >
                  {allTestPointsList.map((tp) => (
                    <option key={tp.id} value={tp.id}>
                      {tp.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setBlackProbe('TP_BAT_NEG')}
                className="flex-1 px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-[12px] font-bold"
              >
                COM → АКБ (-)
              </button>
              <button
                type="button"
                onClick={() => {
                  const r = redProbe;
                  setRedProbe(blackProbe);
                  setBlackProbe(r);
                }}
                className="px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-[12px] font-bold inline-flex items-center gap-1"
              >
                <ArrowLeftRight className="w-3.5 h-3.5" />
                Поменять
              </button>
            </div>
          </div>

          {/* 2. Vehicle Controls */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3">
            <div className="font-extrabold text-sm flex items-center gap-1.5">
              <KeyRound className="w-4 h-4 text-sky-500" />
              Замок зажигания и нагрузки
            </div>

            <div className="grid grid-cols-4 gap-1.5">
              {(['OFF', 'IGN', 'START', 'RUN'] as IgnitionMode[]).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => handleIgnition(mode)}
                  className={`py-2 rounded-xl text-xs font-extrabold border transition-all ${
                    hwState.ignition === mode
                      ? mode === 'START'
                        ? 'bg-amber-500 border-amber-400 text-slate-950'
                        : mode === 'RUN'
                          ? 'bg-emerald-500 border-emerald-400 text-white'
                          : 'bg-sky-500 border-sky-400 text-white'
                      : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setHwState((p) => ({ ...p, headlightsOn: !p.headlightsOn }))}
                className={`p-2 rounded-xl border text-xs font-bold inline-flex items-center justify-center gap-1 ${
                  hwState.headlightsOn
                    ? 'bg-yellow-500/20 border-yellow-500/60 text-yellow-500'
                    : 'border-slate-200 dark:border-slate-800 text-slate-500'
                }`}
              >
                <Lightbulb className="w-3.5 h-3.5" />
                Фары
              </button>
              <button
                type="button"
                onClick={() => setHwState((p) => ({ ...p, fanTestOn: !p.fanTestOn }))}
                className={`p-2 rounded-xl border text-xs font-bold inline-flex items-center justify-center gap-1 ${
                  hwState.fanTestOn
                    ? 'bg-cyan-500/20 border-cyan-500/60 text-cyan-400'
                    : 'border-slate-200 dark:border-slate-800 text-slate-500'
                }`}
              >
                <Fan className="w-3.5 h-3.5" />
                Вент.
              </button>
              <button
                type="button"
                onClick={() =>
                  setHwState((p) => ({
                    ...p,
                    ignition: 'OFF',
                    headlightsOn: false,
                    fanTestOn: false,
                    sleepMode: !p.sleepMode,
                  }))
                }
                className={`p-2 rounded-xl border text-xs font-bold inline-flex items-center justify-center gap-1 ${
                  hwState.sleepMode
                    ? 'bg-indigo-500/20 border-indigo-500/60 text-indigo-400'
                    : 'border-slate-200 dark:border-slate-800 text-slate-500'
                }`}
              >
                <Moon className="w-3.5 h-3.5" />
                Сон
              </button>
            </div>
          </div>

          {/* 3. Selected 3D Component Inspector & Repair Actions */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3">
            <div className="font-extrabold text-sm flex items-center gap-1.5">
              <Wrench className="w-4 h-4 text-emerald-500" />
              Инспектор узла и ремонт
            </div>

            {!selectedComponent ? (
              <p className="text-xs text-slate-500">
                Кликните на любой узел в 3D или выберите выше, чтобы проверить его пины и выполнить ремонт.
              </p>
            ) : (
              <div className="space-y-3">
                {/* Pin Probe Shortcuts */}
                {componentTestPoints.length > 0 && (
                  <div className="space-y-1.5">
                    <div className="text-[12px] font-bold uppercase tracking-wider text-slate-400">
                      Быстро поставить щуп на пин узла
                    </div>
                    {componentTestPoints.map((tp) => (
                      <div
                        key={tp.id}
                        className="flex items-center justify-between gap-2 p-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="font-bold truncate">{tp.label}</div>
                          <div className="text-[11px] text-slate-500 truncate">{tp.description}</div>
                        </div>
                        <div className="flex gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => handlePlaceProbe('red', tp.id)}
                            className={`px-2 py-1 rounded-lg text-[11px] font-extrabold ${
                              redProbe === tp.id
                                ? 'bg-rose-500 text-white'
                                : 'bg-rose-500/15 text-rose-500 hover:bg-rose-500/25'
                            }`}
                          >
                            +
                          </button>
                          <button
                            type="button"
                            onClick={() => handlePlaceProbe('black', tp.id)}
                            className={`px-2 py-1 rounded-lg text-[11px] font-extrabold ${
                              blackProbe === tp.id
                                ? 'bg-slate-700 text-white'
                                : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200'
                            }`}
                          >
                            COM
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* No-Spoiler Diagnostic Gate in Missions */}
                {missionId !== 'free' && !revealedMap[selectedComponent] && (
                  <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/40 text-xs space-y-2">
                    <div className="font-bold text-amber-600 dark:text-amber-300">
                      Состояние узла не определено
                    </div>
                    <p className="text-[12px] text-slate-600 dark:text-slate-300">
                      Проверьте пины мультиметром выше, включите тепловизор или осмотрите узел глазами перед заменой.
                    </p>
                    <button
                      type="button"
                      onClick={() => revealComponent(selectedComponent)}
                      className="w-full py-2 px-3 rounded-xl text-xs font-extrabold bg-amber-500 hover:bg-amber-400 text-slate-950 inline-flex items-center justify-center gap-1.5"
                    >
                      <Search className="w-3.5 h-3.5" />
                      Осмотреть узел вблизи
                    </button>
                  </div>
                )}

                {/* Component Specific Physical Actions (visible once inspected or in Free Sandbox) */}
                {(missionId === 'free' || Boolean(revealedMap[selectedComponent])) && (
                  <>
                {selectedComponent === 'BATTERY' && (
                  <div className="space-y-2">
                    <div className="text-xs text-slate-500 flex items-center gap-1.5">
                      <Battery className="w-4 h-4 text-emerald-500" />
                      Напряжение на клеммах: {solution.batteryVoltage.toFixed(2)} В
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setHwState((p) => ({ ...p, batteryNegConnected: !p.batteryNegConnected }))
                      }
                      className="w-full py-2 px-3 rounded-xl text-xs font-bold bg-sky-500/15 text-sky-600 dark:text-sky-300 border border-sky-500/40"
                    >
                      {hwState.batteryNegConnected
                        ? 'Снять минусовую клемму АКБ (-)'
                        : 'Надеть минусовую клемму АКБ (-)'}
                    </button>
                  </div>
                )}

                {selectedComponent === 'GND_CHASSIS' && (
                  <div className="space-y-2">
                    <div className="text-xs">
                      Состояние болта массы кузова:{' '}
                      <span className={hwState.chassisGroundOxidized ? 'text-rose-500 font-bold' : 'text-emerald-500 font-bold'}>
                        {hwState.chassisGroundOxidized ? 'Окислен (0.35 Ом)' : 'Чистый контакт (0.001 Ом)'}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setHwState((p) => ({ ...p, chassisGroundOxidized: !p.chassisGroundOxidized }))
                      }
                      className="w-full py-2 px-3 rounded-xl text-xs font-extrabold bg-emerald-500 text-white"
                    >
                      {hwState.chassisGroundOxidized ? 'Зачистить массу кузова' : 'Имитировать окисел (Sandbox)'}
                    </button>
                  </div>
                )}

                {selectedComponent === 'GND_ENGINE' && (
                  <div className="space-y-2">
                    <div className="text-xs">
                      Косичка массы ДВС (G102):{' '}
                      <span className={hwState.engineGroundOxidized ? 'text-rose-500 font-bold' : 'text-emerald-500 font-bold'}>
                        {hwState.engineGroundOxidized ? 'Сильная коррозия (0.65 Ом)' : 'Чистая медь (0.0015 Ом)'}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setHwState((p) => ({ ...p, engineGroundOxidized: !p.engineGroundOxidized }))
                      }
                      className="w-full py-2 px-3 rounded-xl text-xs font-extrabold bg-emerald-500 text-white"
                    >
                      {hwState.engineGroundOxidized ? 'Зачистить массу ДВС до блеска' : 'Имитировать окисел ДВС'}
                    </button>
                  </div>
                )}

                {(FUSE_IDS as ComponentId[]).includes(selectedComponent) && (
                  <div className="space-y-2">
                    {(() => {
                      const fid = selectedComponent as FuseId;
                      const f = hwState.fuses[fid];
                      return (
                        <>
                          <div className="text-xs font-bold">{f.label}</div>
                          <div className="text-xs text-slate-500">
                            Статус:{' '}
                            <span className={f.blown ? 'text-rose-500 font-bold' : f.inserted ? 'text-emerald-500 font-bold' : 'text-amber-500 font-bold'}>
                              {!f.inserted ? 'Вынут из гнезда' : f.blown ? 'ПЕРЕГОРЕЛ (обрыв)' : `Исправен (шунт ${(f.shuntOhm * 1000).toFixed(1)} мОм)`}
                            </span>
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            <button
                              type="button"
                              onClick={() => toggleFuseInserted(fid)}
                              className="py-2 px-2.5 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700"
                            >
                              {f.inserted ? 'Вынуть пред' : 'Вставить пред'}
                            </button>
                            <button
                              type="button"
                              onClick={() => (f.blown ? replaceFuse(fid) : toggleFuseFault(fid))}
                              className={`py-2 px-2.5 rounded-xl text-xs font-extrabold text-white ${
                                f.blown ? 'bg-emerald-500' : 'bg-rose-500/80'
                              }`}
                            >
                              {f.blown ? 'Заменить на новый' : 'Сжечь (тест)'}
                            </button>
                          </div>
                        </>
                      );
                    })()}
                  </div>
                )}

                {(RELAY_IDS as ComponentId[]).includes(selectedComponent) && (
                  <div className="space-y-2">
                    {(() => {
                      const rid = selectedComponent as RelayId;
                      const r = hwState.relays[rid];
                      return (
                        <>
                          <div className="text-xs font-bold">{r.label}</div>
                          <div className="text-xs text-slate-500">
                            Состояние:{' '}
                            <span className={!r.inserted ? 'text-amber-500 font-bold' : 'text-slate-300 font-semibold'}>
                              {!r.inserted ? 'Вынуто из блока' : 'Установлено в гнездо'}
                            </span>
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            <button
                              type="button"
                              onClick={() => toggleRelayInserted(rid)}
                              className="py-2 px-2.5 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700"
                            >
                              {r.inserted ? 'Вынуть реле' : 'Вставить реле'}
                            </button>
                            <button
                              type="button"
                              onClick={() => (r.faultyContacts ? replaceRelay(rid) : toggleRelayFault(rid))}
                              className={`py-2 px-2.5 rounded-xl text-xs font-extrabold text-white ${
                                r.faultyContacts ? 'bg-emerald-500' : 'bg-sky-600'
                              }`}
                            >
                              {r.faultyContacts ? 'Поставить новое реле' : 'Заведомо исправное'}
                            </button>
                          </div>
                        </>
                      );
                    })()}
                  </div>
                )}

                {selectedComponent === 'FAN_CONN' && (
                  <div className="space-y-2">
                    <div className="text-xs">
                      Разъём вентилятора:{' '}
                      <span className={hwState.connectors.FAN.oxidized ? 'text-rose-500 font-bold' : 'text-emerald-500 font-bold'}>
                        {hwState.connectors.FAN.oxidized ? 'Зелёный окисел на пинах!' : 'Контакты чистые'}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => toggleConnector('FAN')}
                        className="py-2 px-2.5 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700"
                      >
                        {hwState.connectors.FAN.connected ? 'Снять фишку' : 'Надеть фишку'}
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleConnectorOxide('FAN')}
                        className="py-2 px-2.5 rounded-xl text-xs font-extrabold bg-emerald-500 text-white"
                      >
                        {hwState.connectors.FAN.oxidized ? 'Отмыть очистителем' : 'Окислить (тест)'}
                      </button>
                    </div>
                  </div>
                )}

                {selectedComponent === 'ECU' && (
                  <div className="space-y-2">
                    <div className="text-xs flex items-center gap-1.5">
                      <Cpu className="w-4 h-4 text-emerald-500" />
                      ЭБУ двигателя: {solution.ecuAlive ? 'На связи (питание OK)' : 'Нет питания / спит'}
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleConnector('ECU')}
                      className="w-full py-2 px-3 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700"
                    >
                      {hwState.connectors.ECU.connected ? 'Отстегнуть разъём ЭБУ' : 'Подключить разъём ЭБУ'}
                    </button>
                  </div>
                )}

                {selectedComponent === 'FUEL_PUMP' && (
                  <div className="space-y-2">
                    <div className="text-xs flex items-center gap-1.5">
                      <Flame className="w-4 h-4 text-purple-500" />
                      Бензонасос: {solution.fuelPumpRunning ? 'Качает топливо (~6 А)' : 'Остановлен'}
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleConnector('FUEL_PUMP')}
                      className="w-full py-2 px-3 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700"
                    >
                      {hwState.connectors.FUEL_PUMP.connected ? 'Снять фишку насоса' : 'Подключить фишку насоса'}
                    </button>
                  </div>
                )}

                {selectedComponent === 'BCM' && (
                  <div className="space-y-2">
                    <div className="text-xs">
                      Доп. проводка на BCM:{' '}
                      <span className={hwState.bcmAwakeFault ? 'text-rose-500 font-bold' : 'text-emerald-500 font-bold'}>
                        {hwState.bcmAwakeFault ? 'Обнаружен нештатный GPS-трекер (+420 мА)!' : 'Штатная проводка, BCM спит'}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => toggleConnector('BCM')}
                        className="py-2 px-2.5 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700"
                      >
                        {hwState.connectors.BCM.connected ? 'Снять разъём BCM' : 'Надеть разъём BCM'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setHwState((p) => ({ ...p, bcmAwakeFault: !p.bcmAwakeFault }))}
                        className="py-2 px-2.5 rounded-xl text-xs font-extrabold bg-emerald-500 text-white"
                      >
                        {hwState.bcmAwakeFault ? 'Удалить трекер (колхоз)' : 'Подкинуть утечку'}
                      </button>
                    </div>
                  </div>
                )}

                {selectedComponent === 'ALTERNATOR' && (
                  <div className="space-y-2">
                    <div className="text-xs">
                      Статус зарядки: {solution.engineRunning && hwState.connectors.ALTERNATOR.connected ? 'Идёт заряд 14.35 В' : 'Не заряжает'}
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleConnector('ALTERNATOR')}
                      className="w-full py-2 px-3 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700"
                    >
                      {hwState.connectors.ALTERNATOR.connected ? 'Отключить фишку/провод генератора' : 'Подключить генератор'}
                    </button>
                  </div>
                )}
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
