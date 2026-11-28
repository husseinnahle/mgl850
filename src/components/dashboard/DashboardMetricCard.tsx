export function DashboardMetricCard({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="col">
      <div className="card h-100">
        <div className="card-body">
          <h3 className="h6 text-body-secondary">{label}</h3>
          <p className="h5 mb-0">{value}</p>
        </div>
      </div>
    </div>
  );
}
