import { useState } from "react";
import { Button, Dialog, Tag } from "tdesign-react";
import { CheckCircleFilledIcon, ErrorCircleFilledIcon } from "tdesign-icons-react";
import type { IntegrityResult } from "../../../types";
import { formatDateTime } from "../../../utils/format";

export function AuditIntegrityCard(props: { integrity: IntegrityResult | null }) {
  const [open, setOpen] = useState(false);
  const data = props.integrity;
  const anomaly = data?.conclusion === "anomaly";

  return (
    <section className="integrity-card" data-testid="integrity-card">
      <div className={"integrity-icon" + (anomaly ? " is-anomaly" : "")}>
        {anomaly ? <ErrorCircleFilledIcon size="24px" /> : <CheckCircleFilledIcon size="24px" />}
      </div>
      <div className="integrity-main">
        <div className="integrity-title">
          完整性校验
          <Tag
            data-testid="integrity-status"
            theme={anomaly ? "danger" : "success"}
            variant="light"
          >
            {data ? (anomaly ? "异常" : "通过") : "校验中"}
          </Tag>
        </div>
        <div className="integrity-meta">
          <span data-testid="integrity-time">最近校验时间：{data ? formatDateTime(data.checkedAt) : "读取中"}</span>
          <span>覆盖区间：{data ? formatDateTime(data.coveredFrom) + " 至 " + formatDateTime(data.coveredTo) : "读取中"}</span>
          <span>已复核 {data ? data.checkedCount.toLocaleString("zh-CN") : "-"} 条记录</span>
        </div>
      </div>
      <Button variant="text" onClick={() => setOpen(true)} disabled={!data}>查看详情</Button>

      <Dialog
        visible={open}
        onClose={() => setOpen(false)}
        header="完整性校验详情"
        footer={
          <Button theme="primary" onClick={() => setOpen(false)}>知道了</Button>
        }
      >
        {data ? (
          <div className="integrity-dialog">
            <p><strong>结论：</strong>{anomaly ? "存在未通过分段的摘要，需要人工复核" : "最近 24 小时的全部审计分段摘要与链式记录一致"}</p>
            <p><strong>算法：</strong>{data.algorithm}</p>
            <p><strong>覆盖区间：</strong>{formatDateTime(data.coveredFrom)} 至 {formatDateTime(data.coveredTo)}</p>
            <p><strong>最近校验：</strong>{formatDateTime(data.checkedAt)}，复核 {data.checkedCount.toLocaleString("zh-CN")} 条记录</p>
            <p><strong>口径：</strong>每小时生成一段摘要，段间以前一段摘要作为盐值；任一分段被改写，后续分段的摘要都会失配。</p>
          </div>
        ) : null}
      </Dialog>
    </section>
  );
}
