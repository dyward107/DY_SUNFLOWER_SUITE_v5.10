import React, { useState, useEffect } from 'react';
import NavBar from './components/Global/NavBar';
import Dashboard from './components/Global/Dashboard';
import CaseDetailScreen from './components/CaseDetail/CaseDetailScreen';
import { CaseListView } from './components/moduleA/CaseListView';
import { CaseIntakeForm } from './components/moduleA/CaseIntakeForm';
import { TaskListView } from './components/moduleB/TaskListView';
import { NewTaskModal } from './components/moduleB/NewTaskModal';
import { TaskDetailModal } from './components/moduleB/TaskDetailModal';
import { CalendarView } from './components/moduleC/CalendarView';
import { CorrespondenceLogView } from './components/moduleK/CorrespondenceLogView';
import { GlobalTaskBar } from './components/Global/GlobalTaskBar';
import { referenceData } from '../data/reference/loadReferenceData';

const App: React.FC = () => {
  const [dbInitialized, setDbInitialized] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState('dashboard');
  const [selectedCaseId, setSelectedCaseId] = useState<string | null>(null);
  
  // SINGLE case intake system
  const [showCaseIntakeForm, setShowCaseIntakeForm] = useState(false);
  
  // Task management
  const [showNewTaskModal, setShowNewTaskModal] = useState(false);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [taskListRefresh, setTaskListRefresh] = useState(0);

  // Global timer state
  const [globalTimerTask, setGlobalTimerTask] = useState<{
    taskId: string;
    taskTitle: string;
    isRunning: boolean;
    elapsedSeconds: number;
  } | null>(null);

  useEffect(() => {
    const initializeDB = async () => {
      try {
        if (window.electronAPI) {
          console.log('🚀 Initializing database...');
          const result = await window.electronAPI.db.init();
          console.log('📊 Database initialization result:', result);
          
          if (result && result.success) {
            // Load reference data on app startup
            referenceData.loadData();
            console.log('Reference data loaded:', {
              attorneys: referenceData.getAttorneyList().length,
              courts: referenceData.getVenueCourtOptions().length,
              rules: referenceData.getVenueRules().length
            });
            
            setDbInitialized(true);
            console.log('✅ Database and reference data initialized successfully');
          } else {
            throw new Error('Database initialization failed - no success response');
          }
        } else {
          throw new Error('Electron API not available - this app must run in Electron');
        }
      } catch (err) {
        console.error('💥 Database initialization error:', err);
        setError(err instanceof Error ? err.message : 'Failed to initialize database');
      }
    };

    initializeDB();
  }, []);

  const handleNavigate = (page: string, caseId?: string) => {
    // Close any open modals/forms when navigating
    setShowCaseIntakeForm(false);
    setShowNewTaskModal(false);
    setSelectedTaskId(null);
    
    setCurrentPage(page);
    if (caseId) {
      setSelectedCaseId(caseId);
    }
    if (page === 'cases') {
      setSelectedCaseId(null);
    }
  };

  const handleNewCase = async (caseData: any) => {
    try {
      if (window.electronAPI) {
        console.log('Creating case with data:', caseData);
        const result = await window.electronAPI.cases.create(caseData);
        console.log('Case creation result:', result);
        
        if (result && result.success) {
          return { success: true, id: result.id };
        } else {
          throw new Error('Case creation failed - no success response');
        }
      } else {
        throw new Error('Electron API not available');
      }
    } catch (error) {
      console.error('Failed to create case:', error);
      const errorMessage = error instanceof Error ? error.message : 'Failed to create case. Please check the console for details.';
      alert(errorMessage);
      throw error;
    }
  };

  const handleCaseSuccess = (caseId: string) => {
    setSelectedCaseId(caseId);
    setCurrentPage('case-detail');
    setShowCaseIntakeForm(false);
  };

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-cream">
        <div className="bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded">
          <strong className="font-bold">Error: </strong>
          <span className="block sm:inline">{error}</span>
        </div>
      </div>
    );
  }

  if (!dbInitialized) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-cream">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-400 mx-auto"></div>
          <p className="mt-4 text-gray-800">Initializing database...</p>
        </div>
      </div>
    );
  }

  // If viewing a case detail, show full screen case detail
  if (currentPage === 'case-detail' && selectedCaseId) {
    return (
      <CaseDetailScreen
        caseId={selectedCaseId}
        onBack={() => handleNavigate('cases')}
      />
    );
  }

  // If showing case intake form, show it full screen
  function handleTimerChange(taskId: string, taskTitle: string, isRunning: boolean, elapsedSeconds: number) {
    if (isRunning || elapsedSeconds > 0) {
      setGlobalTimerTask({ taskId, taskTitle, isRunning, elapsedSeconds });
    } else {
      setGlobalTimerTask(null);
    }
  }

  function handleGlobalTimerStartStop() {
    // This will be handled by re-opening the task modal if needed
    // For now, just allow control from the modal
    if (globalTimerTask) {
      setSelectedTaskId(globalTimerTask.taskId);
    }
  }

  if (showCaseIntakeForm) {
    return (
      <CaseIntakeForm
        onSave={handleNewCase}
        onCancel={() => setShowCaseIntakeForm(false)}
        onSuccess={handleCaseSuccess}
      />
    );
  }

  return (
    <div className="flex h-screen bg-cream">
      <NavBar currentPage={currentPage} onNavigate={handleNavigate} />
      <main className="flex-1 overflow-y-auto">
        {currentPage === 'dashboard' && (
          <Dashboard
            onNavigate={handleNavigate}
            onOpenNewCase={() => setShowCaseIntakeForm(true)}
            onOpenNewTask={() => setShowNewTaskModal(true)}
            onOpenNewCommunication={() => {
              alert('Communication functionality coming soon');
            }}
          />
        )}

        {currentPage === 'cases' && (
          <CaseListView
            onNavigate={handleNavigate}
            onOpenNewCase={() => setShowCaseIntakeForm(true)}
          />
        )}

        {currentPage === 'tasks' && (
          <TaskListView
            onNavigate={handleNavigate}
            onOpenNewTask={() => setShowNewTaskModal(true)}
            onOpenTaskDetail={(taskId) => setSelectedTaskId(taskId)}
            refreshTrigger={taskListRefresh}
          />
        )}

        {currentPage === 'calendar' && (
          <CalendarView
            onNavigate={handleNavigate}
            onOpenNewEvent={() => {
              // CalendarView manages its own modal state
            }}
          />
        )}

        {currentPage === 'communications' && (
          <CorrespondenceLogView
            onNavigate={handleNavigate}
            onOpenNewCorrespondence={() => {
              // CorrespondenceLogView manages its own modal state
            }}
          />
        )}

        {currentPage === 'analytics' && (
          <div className="min-h-screen bg-cream text-gray-900 p-6">
            <div className="max-w-7xl mx-auto">
              <h1 className="text-3xl font-bold mb-6">Analytics</h1>
              <div className="bg-white rounded-lg p-6 border border-border shadow-sm">
                <p className="text-gray-600">Analytics functionality coming soon</p>
              </div>
            </div>
          </div>
        )}

        {currentPage === 'settings' && (
          <div className="min-h-screen bg-cream text-gray-900 p-6">
            <div className="max-w-7xl mx-auto">
              <h1 className="text-3xl font-bold mb-6">Settings</h1>
              <div className="bg-white rounded-lg p-6 border border-border shadow-sm">
                <p className="text-gray-600">Settings functionality coming soon</p>
              </div>
            </div>
          </div>
        )}

        {/* Task Modal */}
        {showNewTaskModal && (
          <NewTaskModal
            isOpen={showNewTaskModal}
            onClose={() => setShowNewTaskModal(false)}
            onSave={async (taskData) => {
              if (window.electronAPI) {
                const result = await window.electronAPI.tasks.create(taskData);
                setTaskListRefresh(prev => prev + 1);
                return result;
              }
              throw new Error('Electron API not available');
            }}
          />
        )}

        {/* Task Detail Modal */}
        {selectedTaskId && (
          <TaskDetailModal
            taskId={selectedTaskId}
            isOpen={!!selectedTaskId}
            onClose={() => {
              setSelectedTaskId(null);
              setTaskListRefresh(prev => prev + 1);
            }}
            onUpdate={() => setTaskListRefresh(prev => prev + 1)}
            onTimerChange={handleTimerChange}
          />
        )}
      </main>

      {/* Global Task Bar */}
      <GlobalTaskBar
        taskId={globalTimerTask?.taskId || null}
        taskTitle={globalTimerTask?.taskTitle || ''}
        isRunning={globalTimerTask?.isRunning || false}
        elapsedSeconds={globalTimerTask?.elapsedSeconds || 0}
        onStartStop={handleGlobalTimerStartStop}
        onClose={() => setGlobalTimerTask(null)}
        onOpenTask={() => globalTimerTask && setSelectedTaskId(globalTimerTask.taskId)}
      />
    </div>
  );
};

export default App;
