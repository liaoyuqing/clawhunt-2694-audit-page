import { useState } from "react";
import { Button, Loading } from "tdesign-react";
import type { AuditLogDetail } from "../../../types";
import { formatValue } from "../../../utils/format";

export function AuditDiffPanel(props: { detail?: AuditLogDetail; loading: boolean }) {
  const [showAll, setShowAll] = useState(false);
  const { detail, loading } = props;

  if (loading || !detail) {
    return (
      <div className="diff-panel" data-testid="diff-panel" aria-expanded="true">
        <Loading loading size="small" text="正在读取本次变更的前后快照…" />
      </div>
    );
  }

  const keys = Array.from(new Set(Object.keys(detail.before).concat(Object.keys(detail.after))));
  const changed = keys.filter((k) => formatValue(detail.before[k]) !== formatValue(detail.after[k]));
  const visible = showAll ? keys : keys.slice(0, 12);

  return (
    <div className="diff-panel" data-testid="diff-panel" aria-expanded="true">
      <div className="diff-head">
        <span>变更摘要</span>
        <code className="diff-req">{detail.requestId}</code>
        <span className="diff-count">共 {keys.length} 个字段，{changed.length} 个发生变更</span>
        <span className="diff-legend"><i className="dot dot-before" />变更前 <i className="dot dot-after" />变更后</span>
      </div>
      <div className="diff-table">
        <div className="diff-row diff-row-head">
          <span>字段</span>
          <span>变更前</span>
          <span>变更后</span>
        </div>
        {visible.map((k) => {
          const isChanged = changed.indexOf(k) >= 0;
          return (
            <div className={"diff-row" + (isChanged ? " diff-row-changed" : "")} key={k}>
              <span className="diff-key">{k}</span>
              <span className={"diff-before" + (isChanged ? " is-changed" : "")}>{formatValue(detail.before[k])}</span>
              <span className={"diff-after" + (isChanged ? " is-changed" : "")}>{formatValue(detail.after[k])}</span>
            </div>
          );
        })}
      </div>
      {keys.length > 12 ? (
        <Button variant="text" size="small" onClick={() => setShowAll(!showAll)}>
          {showAll ? "收起未变更字段" : "展开其余 " + (keys.length - 12) + " 个字段"}
        </Button>
      ) : null}
    </div>
  );
}
