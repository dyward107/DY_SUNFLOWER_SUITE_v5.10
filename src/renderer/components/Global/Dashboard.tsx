import React, { useEffect, useState } from 'react';
import { Plus, Briefcase, CheckSquare, Calendar } from 'lucide-react';

interface DashboardProps {
  onNavigate: (page: string) => void;
  onOpenNewCase: () => void;
  onOpenNewTask: () => void;
  onOpenNewCommunication: () => void;
}

interface DashboardStats {
  activeCases: number;
  tasksDueToday: number;
  overdueTasks: number;
  upcomingEvents: number;
}

const Dashboard: React.FC<DashboardProps> = ({
  onNavigate,
  onOpenNewCase,
  onOpenNewTask,
  onOpenNewCommunication,
}) => {
  const [stats, setStats] = useState<DashboardStats>({
    activeCases: 0,
    tasksDueToday: 0,
    overdueTasks: 0,
    upcomingEvents: 0,
  });

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      if (window.electronAPI) {
        // Load active cases
        const cases = await window.electronAPI.db.query(
          "SELECT COUNT(*) as count FROM cases WHERE status = 'Open'"
        );
        const activeCases = cases[0]?.count || 0;

        // Load tasks due today
        const today = new Date().toISOString().split('T')[0];
        const tasksToday = await window.electronAPI.db.query(
          "SELECT COUNT(*) as count FROM tasks WHERE due_date = ? AND status != 'Complete'",
          [today]
        );
        const tasksDueToday = tasksToday[0]?.count || 0;

        // Load overdue tasks
        const overdue = await window.electronAPI.db.query(
          "SELECT COUNT(*) as count FROM tasks WHERE due_date < ? AND status != 'Complete'",
          [today]
        );
        const overdueTasks = overdue[0]?.count || 0;

        // Load upcoming events (next 7 days)
        const nextWeek = new Date();
        nextWeek.setDate(nextWeek.getDate() + 7);
        const upcoming = await window.electronAPI.db.query(
          "SELECT COUNT(*) as count FROM calendar_events WHERE event_date BETWEEN date('now') AND ?",
          [nextWeek.toISOString().split('T')[0]]
        );
        const upcomingEvents = upcoming[0]?.count || 0;

        setStats({
          activeCases: Number(activeCases),
          tasksDueToday: Number(tasksDueToday),
          overdueTasks: Number(overdueTasks),
          upcomingEvents: Number(upcomingEvents),
        });
      }
    } catch (error) {
      console.error('Failed to load dashboard stats:', error);
    }
  };

  const statCards = [
    {
      title: 'Active Cases',
      value: stats.activeCases,
      icon: Briefcase,
      color: 'bg-sky',
      onClick: () => onNavigate('cases'),
    },
    {
      title: 'Tasks Due Today',
      value: stats.tasksDueToday,
      icon: CheckSquare,
      color: 'bg-sunflower-gold',
      onClick: () => onNavigate('tasks'),
    },
    {
      title: 'Overdue Tasks',
      value: stats.overdueTasks,
      icon: CheckSquare,
      color: 'bg-coral',
      onClick: () => onNavigate('tasks'),
    },
    {
      title: 'Upcoming Events',
      value: stats.upcomingEvents,
      icon: Calendar,
      color: 'bg-sage',
      onClick: () => onNavigate('calendar'),
    },
  ];

  return (
    <div className="min-h-screen bg-cream text-brown-text p-6">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-3xl font-bold mb-6">Dashboard</h1>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {statCards.map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.title}
                onClick={card.onClick}
                className="card stat-card cursor-pointer"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-brown-muted text-sm mb-1">{card.title}</p>
                    <p className="text-3xl font-bold">{card.value}</p>
                  </div>
                  <div className={`${card.color} p-3 rounded-lg`}>
                    <Icon className="h-6 w-6 text-gray-900" />
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Quick Actions */}
        <div className="card mb-8">
          <h2 className="text-xl font-bold mb-4">Quick Actions</h2>
          <div className="flex flex-wrap gap-3">
            <button
              onClick={onOpenNewCase}
              className="btn btn-primary"
            >
              <Plus className="h-5 w-5" />
              <span>New Case</span>
            </button>
            <button
              onClick={onOpenNewTask}
              className="btn btn-secondary"
            >
              <Plus className="h-5 w-5" />
              <span>Add Task</span>
            </button>
            <button
              onClick={onOpenNewCommunication}
              className="btn btn-secondary"
            >
              <Plus className="h-5 w-5" />
              <span>Log Communication</span>
            </button>
          </div>
        </div>

        {/* Recent Activity */}
        <div className="card">
          <h2 className="text-xl font-bold mb-4 text-brown-text">Recent Activity</h2>
          <div className="text-brown-muted text-sm">
            Recent activity will appear here...
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;

