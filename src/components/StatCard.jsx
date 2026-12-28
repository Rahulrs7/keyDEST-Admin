import {
  Users,
  UserCheck,
  Keyboard,
  Gauge,
  TrendingUp,
} from "lucide-react";

const iconMap = {
  users: Users,
  active: UserCheck,
  tests: Keyboard,
  speed: Gauge,
};

function StatCard({ title, value, growth, icon, color, description }) {
  const Icon = iconMap[icon];

  return (
    <div className="stat-card">

      <div className="stat-top">
        <div>
          <p className="stat-title">{title}</p>
          <h2 className="stat-value">{value}</h2>
        </div>

        <div
          className="stat-icon"
          style={{
            background: `${color}15`,
            color: color,
          }}
        >
          <Icon size={22} />
        </div>
      </div>

      <div className="stat-bottom">

        <span className="stat-growth">
          <TrendingUp size={14} />
          {growth}
        </span>

        <span className="stat-description">
          {description}
        </span>

      </div>

    </div>
  );
}

export default StatCard;