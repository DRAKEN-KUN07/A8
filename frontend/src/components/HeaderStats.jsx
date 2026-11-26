import { CheckCircle2, Clock, ListTodo, Loader2, Plus, Sparkles, Wifi, WifiOff } from 'lucide-react';

export function HeaderStats({ stats, apiHealth, onOpenCreate }) {
  const completionRate =
    stats.total > 0 ? Math.round((stats.completed / stats.total) * 100) : 0;

  return (
    <header className="hero-header">
      <div className="hero-top">
        <div>
          <div className="brand-row">
            <span className="brand-icon" aria-hidden="true">
              <Sparkles size={20} />
            </span>
            <h1>TaskFlow</h1>
            <span className={`health-pill health-${apiHealth}`} title="Backend API status">
              {apiHealth === 'connected' && (
                <>
                  <Wifi size={13} /> API Connected
                </>
              )}
              {apiHealth === 'checking' && (
                <>
                  <Loader2 size={13} className="spin" /> Syncing
                </>
              )}
              {apiHealth === 'offline' && (
                <>
                  <WifiOff size={13} /> API Offline
                </>
              )}
            </span>
          </div>
          <p className="hero-subtitle">
            Stay organized with real-time Express &amp; MongoDB task synchronization.
          </p>
        </div>

        <button type="button" className="btn btn-primary" onClick={onOpenCreate}>
          <Plus size={18} />
          <span>New Task</span>
        </button>
      </div>

      <div className="stats-grid" aria-label="Task summary statistics">
        <div className="stat-card">
          <div className="stat-label">
            <ListTodo size={16} /> Total Tasks
          </div>
          <div className="stat-value">{stats.total}</div>
        </div>
        <div className="stat-card stat-pending">
          <div className="stat-label">
            <Clock size={16} /> Pending
          </div>
          <div className="stat-value">{stats.pending}</div>
        </div>
        <div className="stat-card stat-progress">
          <div className="stat-label">
            <Loader2 size={16} /> In Progress
          </div>
          <div className="stat-value">{stats.inProgress}</div>
        </div>
        <div className="stat-card stat-completed">
          <div className="stat-label">
            <CheckCircle2 size={16} /> Completed
          </div>
          <div className="stat-value">
            {stats.completed} <span className="stat-percent">({completionRate}%)</span>
          </div>
        </div>
      </div>

      <div className="progress-track" aria-label={`Overall completion ${completionRate}%`}>
        <div className="progress-fill" style={{ width: `${completionRate}%` }} />
      </div>
    </header>
  );
}
