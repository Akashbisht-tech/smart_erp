import { useApi } from "../../api/useApi";
import {
  Badge, Card, Empty, ErrorState, Loader, PageHeader, StatTile, marksTone, pct,
} from "../../components/ui";

export default function StudentMarks() {
  const { data, loading, error, reload } = useApi({
    marks: ["/marks/student-marks", { emptyOn404: true }],
    analytics: ["/analytics/marks", { emptyOn404: true }],
  });

  if (loading) return <Loader />;
  if (error) return <ErrorState error={error} onRetry={reload} />;

  const rows = data.marks?.marks || [];
  const a = data.analytics;

  if (!rows.length) {
    return (
      <>
        <PageHeader title="Marks" />
        <div className="card"><Empty icon="award" title="No marks published yet">Your marks will appear here once faculty enter them.</Empty></div>
      </>
    );
  }

  const percents = rows.map((r) => (r.marksObtained / r.maxMarks) * 100);
  const best = Math.max(...percents);
  const bestIdx = percents.indexOf(best);

  return (
    <>
      <PageHeader title="Marks" subtitle="All assessments published by your faculty" />

      <div className="grid grid-3" style={{ marginBottom: 16 }}>
        <StatTile label="Overall percentage" value={pct(a?.overallPercentage)} sub={`${a?.totalObtained ?? 0} / ${a?.totalMaximum ?? 0} marks`} icon="award" tone={marksTone(a?.overallPercentage || 0)} />
        <StatTile label="Assessments" value={rows.length} sub={`${new Set(rows.map((r) => r.subject)).size} subjects`} icon="file" />
        <StatTile label="Best score" value={pct(best)} sub={rows[bestIdx].subject} icon="chart" tone="good" />
      </div>

      <Card title="Detailed marks" flush>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Subject</th>
                <th className="num">Marks</th>
                <th style={{ width: "28%" }}>Score</th>
                <th>Grade</th>
                <th>Remarks</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => {
                const p = percents[i];
                const tone = marksTone(p);
                return (
                  <tr key={i}>
                    <td className="cell-main">{r.subject}</td>
                    <td className="num">{r.marksObtained} / {r.maxMarks}</td>
                    <td>
                      <div className="row" style={{ flexWrap: "nowrap" }}>
                        <div className="meter-track" style={{ flex: 1, minWidth: 80 }}>
                          <div className={`meter-fill ${tone}`} style={{ width: `${Math.min(100, p)}%` }} />
                        </div>
                        <span className="tabular" style={{ minWidth: 48, textAlign: "right", fontWeight: 600 }}>{pct(p)}</span>
                      </div>
                    </td>
                    <td>{r.grade ? <Badge tone="accent" icon={false}>{r.grade}</Badge> : <span className="muted">—</span>}</td>
                    <td className="text-2">{r.remarks || <span className="muted">—</span>}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
}
