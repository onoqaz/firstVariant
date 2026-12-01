import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ProgressProvider } from './store/useProgressStore';
import { Layout } from './components/Layout';
import { SkillTreePage } from './features/skillTree/SkillTreePage';
import { CourseListPage } from './features/course/CourseListPage';
import { ModuleReaderPage } from './features/course/ModuleReaderPage';
import { QuizzesHubPage } from './features/quiz/QuizzesHubPage';
import { QuizRunnerPage } from './features/quiz/QuizRunnerPage';
import { ReviewQueuePage } from './features/quiz/ReviewQueuePage';
import { MultimeterProbePage } from './features/probe/MultimeterProbePage';
import { GarageSimPage } from './features/garageSim/GarageSimPage';
import { OscilloscopePage } from './features/scope/OscilloscopePage';
import { XRaySchematicsPage } from './features/xray/XRaySchematicsPage';
import { MistakesLabPage } from './features/mistakes/MistakesLabPage';
import { FuelTrimsPage } from './features/fuelTrims/FuelTrimsPage';
import { HuntGamesPage } from './features/hunt/HuntGamesPage';
import { WorkbenchPage } from './features/workbench/WorkbenchPage';
import { GarageToolsPage } from './features/tools/GarageToolsPage';
import { Car3DRepairPage } from './features/car3d/Car3DRepairPage';

export function App() {
  return (
    <ProgressProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Layout />}>
            <Route index element={<SkillTreePage />} />
            <Route path="course" element={<CourseListPage />} />
            <Route path="course/:id" element={<ModuleReaderPage />} />
            <Route path="quizzes" element={<QuizzesHubPage />} />
            <Route path="quiz/:id" element={<QuizRunnerPage />} />
            <Route path="review" element={<ReviewQueuePage />} />
            <Route path="probe" element={<MultimeterProbePage />} />
            <Route path="garage-sim" element={<GarageSimPage />} />
            <Route path="scope" element={<OscilloscopePage />} />
            <Route path="xray" element={<XRaySchematicsPage />} />
            <Route path="mistakes" element={<MistakesLabPage />} />
            <Route path="fuel-trims" element={<FuelTrimsPage />} />
            <Route path="hunt" element={<HuntGamesPage />} />
            <Route path="workbench" element={<WorkbenchPage />} />
            <Route path="car-3d" element={<Car3DRepairPage />} />
            <Route path="tools" element={<GarageToolsPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </ProgressProvider>
  );
}

export default App;
