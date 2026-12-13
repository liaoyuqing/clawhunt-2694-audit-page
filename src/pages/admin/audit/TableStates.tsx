import { Button, Empty } from "tdesign-react";
import { ErrorCircleFilledIcon, RefreshIcon } from "tdesign-icons-react";

export function TableSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div className="table-skeleton" data-testid="table-skeleton" aria-busy="true" aria-label="审计记录加载中">
      <div className="sk-head">
        {[16, 12, 14, 14, 22, 8].map((w, i) => (
          <span className="sk-cell" style={{ width: w + "%" }} key={i} />
        ))}
        <span className="sk-hint">正在加载审计记录…</span>
      </div>
      {Array.from({ length: rows }).map((_, r) => (
        <div className="sk-row" key={r}>
          {[14, 12, 14, 12, 26, 8].map((w, i) => (
            <span className="sk-cell sk-bar" style={{ width: w + "%", animationDelay: r * 60 + i * 30 + "ms" }} key={i} />
          ))}
        </div>
      ))}
    </div>
  );
}

export function TableEmptyState() {
  return (
    <div className="table-state" data-testid="table-empty">
      <Empty description="没有符合条件的审计记录" />
      <p className="state-hint">可以放宽时间范围、清空操作人或敏感级条件后重新查询；空态下筛选栏仍可操作。</p>
    </div>
  );
}

export function TableErrorState(props: { message: string; onRetry: () => void }) {
  return (
    <div className="table-state" data-testid="table-error">
      <div className="state-icon is-error">
        <ErrorCircleFilledIcon size="36px" />
      </div>
      <h3>审计记录加载失败</h3>
      <p className="state-msg">{props.message}</p>
      <p className="state-hint">本次请求没有拿到数据，页面不会在错误状态下显示分页器。</p>
      <Button theme="primary" icon={<RefreshIcon />} data-testid="retry-button" onClick={props.onRetry}>
        重试
      </Button>
    </div>
  );
}
