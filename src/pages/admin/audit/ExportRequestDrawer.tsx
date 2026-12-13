import { useEffect, useState } from "react";
import { Button, Drawer, Textarea } from "tdesign-react";
import { auditApi } from "../../../api/audit";
import type { ExportRequest, FilterState } from "../../../types";

export function ExportRequestDrawer(props: {
  visible: boolean;
  filter: FilterState;
  estimate: number;
  onClose: () => void;
  onSubmitted: (row: ExportRequest) => void;
}) {
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const scope = props.filter.from + " 至 " + props.filter.to;

  useEffect(() => {
    if (props.visible) {
      setError("");
    }
  }, [props.visible]);

  const canSubmit = reason.trim().length >= 8 && !submitting;

  async function submit() {
    setSubmitting(true);
    setError("");
    try {
      const row = await auditApi.requestExport({ scope, reason, estimate: props.estimate });
      props.onSubmitted(row);
      setReason("");
      props.onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : "提交失败，请稍后重试。");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Drawer
      visible={props.visible}
      onClose={props.onClose}
      header="导出申请"
      footer={
        <div className="drawer-footer">
          <Button variant="outline" onClick={props.onClose}>取消</Button>
          <Button theme="primary" data-testid="export-submit" disabled={!canSubmit} loading={submitting} onClick={submit}>
            提交申请
          </Button>
        </div>
      }
      size="560px"
    >
      <div className="export-form" data-testid="export-drawer">
        <div className="export-field">
          <span className="export-label">导出范围</span>
          <div className="export-value" data-testid="export-scope">{scope}</div>
          <span className="export-tip">范围与当前筛选条件一致；明细按时间倒序，含变更前后快照。</span>
        </div>
        <div className="export-field">
          <span className="export-label">预计条数</span>
          <div className="export-value">{props.estimate} 条</div>
          <span className="export-tip">实际导出条数以审批通过时的筛选项为准。</span>
        </div>
        <div className="export-field">
          <span className="export-label">申请理由</span>
          <Textarea
            value={reason}
            maxlength={200}
            autosize={{ minRows: 4, maxRows: 6 }}
            data-testid="export-reason"
            onChange={(v) => setReason(String(v))}
          />
          <span className="export-tip">至少 8 个字，说明用途与保留期限；审批人会据此判断是否放行。</span>
        </div>
        {error ? <div className="export-error" data-testid="export-error">{error}</div> : null}
        <div className="export-note">
          导出文件带水印并绑定申请人账号；申请通过后 24 小时内可下载，超期自动失效。
        </div>
      </div>
    </Drawer>
  );
}
