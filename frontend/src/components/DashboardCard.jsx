
function DashboardCard({ title, value, description, icon }) {
  return (
    <div className="dashboard-card">
      <div className="card-icon">{icon}</div>

      <div>
        <p className="card-title">{title}</p>
        <h2>{value}</h2>
        <small>{description}</small>
      </div>
    </div>
  );
}

export default DashboardCard;
