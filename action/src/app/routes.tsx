import type React from 'react';
import { lazy } from 'react';
import { Award, BookOpen, Sliders } from 'lucide-react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from '../components/Layout';
import { SIMULATOR_TABS } from '../features/simulators/simulatorsMeta';

const CourseListPage = lazy(() =>
  import('../features/course/CourseListPage').then((m) => ({ default: m.CourseListPage }))
);
const ModuleReaderPage = lazy(() =>
  import('../features/course/ModuleReaderPage').then((m) => ({ default: m.ModuleReaderPage }))
);
const QuizRunnerPage = lazy(() =>
  import('../features/quiz/QuizRunnerPage').then((m) => ({ default: m.QuizRunnerPage }))
);
const MultimeterProbePage = lazy(() =>
  import('../features/probe/MultimeterProbePage').then((m) => ({
    default: m.MultimeterProbePage,
  }))
);
const GarageSimPage = lazy(() =>
  import('../features/garageSim/GarageSimPage').then((m) => ({ default: m.GarageSimPage }))
);
const OscilloscopePage = lazy(() =>
  import('../features/scope/OscilloscopePage').then((m) => ({ default: m.OscilloscopePage }))
);
const XRaySchematicsPage = lazy(() =>
  import('../features/xray/XRaySchematicsPage').then((m) => ({
    default: m.XRaySchematicsPage,
  }))
);
const MistakesLabPage = lazy(() =>
  import('../features/mistakes/MistakesLabPage').then((m) => ({ default: m.MistakesLabPage }))
);
const FuelTrimsPage = lazy(() =>
  import('../features/fuelTrims/FuelTrimsPage').then((m) => ({ default: m.FuelTrimsPage }))
);
const HuntGamesPage = lazy(() =>
  import('../features/hunt/HuntGamesPage').then((m) => ({ default: m.HuntGamesPage }))
);
const WorkbenchPage = lazy(() =>
  import('../features/workbench/WorkbenchPage').then((m) => ({ default: m.WorkbenchPage }))
);
const Car3DRepairPage = lazy(() =>
  import('../features/car3d/Car3DRepairPage').then((m) => ({ default: m.Car3DRepairPage }))
);
const SimulatorsPage = lazy(() =>
  import('../features/simulators/SimulatorsPage').then((m) => ({ default: m.SimulatorsPage }))
);
const GarageToolsPage = lazy(() =>
  import('../features/tools/GarageToolsPage').then((m) => ({ default: m.GarageToolsPage }))
);

export interface NavItem {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

export interface NavGroup {
  title: string;
  items: NavItem[];
}

export function getNavGroups(moduleCount: number): NavGroup[] {
  return [
    {
      title: 'Обучение',
      items: [
        {
          to: '/course',
          label: moduleCount > 0 ? `Учебник (${moduleCount} модулей)` : 'Учебник',
          icon: BookOpen,
        },
      ],
    },
    {
      title: 'В гараже',
      items: [
        { to: '/simulators', label: `Симуляторы (${SIMULATOR_TABS.length})`, icon: Sliders },
        { to: '/tools', label: 'Полевой режим', icon: Award },
      ],
    },
  ];
}

export const APP_ROUTE_DEFS: { path: string; element: React.ReactElement }[] = [
  { path: 'course', element: <CourseListPage /> },
  { path: 'course/:id', element: <ModuleReaderPage /> },
  { path: 'quiz/:id', element: <QuizRunnerPage /> },
  { path: 'probe', element: <MultimeterProbePage /> },
  { path: 'garage-sim', element: <GarageSimPage /> },
  { path: 'scope', element: <OscilloscopePage /> },
  { path: 'xray', element: <XRaySchematicsPage /> },
  { path: 'mistakes', element: <MistakesLabPage /> },
  { path: 'fuel-trims', element: <FuelTrimsPage /> },
  { path: 'hunt', element: <HuntGamesPage /> },
  { path: 'workbench', element: <WorkbenchPage /> },
  { path: 'car-3d', element: <Car3DRepairPage /> },
  { path: 'simulators', element: <SimulatorsPage /> },
  { path: 'tools', element: <GarageToolsPage /> },
];

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Layout />}>
        <Route index element={<Navigate to="/course" replace />} />
        {APP_ROUTE_DEFS.map((route) => (
          <Route key={route.path} path={route.path} element={route.element} />
        ))}
        <Route path="*" element={<Navigate to="/course" replace />} />
      </Route>
    </Routes>
  );
}
