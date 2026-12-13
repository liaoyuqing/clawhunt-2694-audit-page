import { useEffect, useState } from "react";
import { Button, DateRangePicker, Input, Select } from "tdesign-react";
import { SearchIcon } from "tdesign-icons-react";
import { auditApi } from "../../../api/audit";
import { actionOptions } from "../../../mocks/fixtures";
import type { Actor, AuditActionType, FilterState, SensitivityFilter } from "../../../types";
import { daysAgoDate } from "../../../utils/format";

const SENSITIVITY_OPTIONS: { key: SensitivityFilter; label: string }[] = [
  { key: "all", label: "全部" },
  { key: "low", label: "低" },
  { key: "medium", label: "中" },
  { key: "high", label: "高" },
];

export function defaultFilter(): FilterState {
  return { from: daysAgoDate(6), to: daysAgoDate(0), actorId: "", actionTypes: [], target: "", sensitivity: "all" };
}

function dateString(v: unknown) {
  if (typeof v === "string") return v.slice(0, 10);
  if (v instanceof Date) {
    const p = (n: number) => String(n).padStart(2, "0");
    return v.getFullYear() + "-" + p(v.getMonth() + 1) + "-" + p(v.getDate());
  }
  return "";
}

export function AuditFilterBar(props: {
  value: FilterState;
  onApply: (next: FilterState) => void;
}) {
  const [draft, setDraft] = useState<FilterState>(props.value);
  const [actors, setActors] = useState<Actor[]>([]);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    setDraft(props.value);
  }, [props.value]);

  function preset(days: number) {
    setDraft({ ...draft, from: daysAgoDate(days - 1), to: daysAgoDate(0) });
  }

  async function searchActors(keyword: string) {
    if (keyword.trim().length < 2) {
      setActors([]);
      return;
    }
    setSearching(true);
    try {
      const list = await auditApi.searchActors(keyword);
      setActors(list);
    } finally {
      setSearching(false);
    }
  }

  const actorOptions = actors.map((a) => ({ value: a.id, label: a.name + " · " + a.dept }));

  return (
    <section className="filter-card" aria-label="审计日志筛选">
      <div className="filter-row">
        <div className="filter-item filter-item-wide" data-testid="filter-date">
          <label className="filter-label">时间范围</label>
          <div className="filter-controls">
            <DateRangePicker
              format="YYYY-MM-DD"
              value={[draft.from, draft.to]}
              onChange={(v) => {
                const arr = Array.isArray(v) ? v : [];
                if (arr.length === 2) {
                  const from = dateString(arr[0]);
                  const to = dateString(arr[1]);
                  if (from && to) setDraft({ ...draft, from, to });
                }
              }}
            />
            <div className="preset-group">
              <button type="button" className="preset" data-testid="filter-preset-7d" onClick={() => preset(7)}>近 7 天</button>
              <button type="button" className="preset" data-testid="filter-preset-30d" onClick={() => preset(30)}>近 30 天</button>
            </div>
          </div>
        </div>

        <div className="filter-item" data-testid="filter-actor">
          <label className="filter-label">操作人</label>
          <Select
            filterable
            clearable
            loading={searching}
            options={actorOptions}
            value={draft.actorId}
            onSearch={searchActors}
            onChange={(v) => setDraft({ ...draft, actorId: typeof v === "string" ? v : "" })}
          />
        </div>

        <div className="filter-item filter-item-wide" data-testid="filter-actions">
          <label className="filter-label">操作类型</label>
          <Select
            multiple
            options={actionOptions}
            value={draft.actionTypes}
            onChange={(v) => setDraft({ ...draft, actionTypes: (v as AuditActionType[]) || [] })}
          />
        </div>

        <div className="filter-item" data-testid="filter-target">
          <label className="filter-label">对象</label>
          <Input
            value={draft.target}
            onChange={(v) => setDraft({ ...draft, target: String(v) })}
            clearable
          />
        </div>

        <div className="filter-item" data-testid="filter-sensitivity">
          <label className="filter-label">敏感级</label>
          <div className="seg" role="group" aria-label="敏感级">
            {SENSITIVITY_OPTIONS.map((opt) => (
              <button
                key={opt.key}
                type="button"
                data-testid={"filter-sensitivity-" + opt.key}
                aria-pressed={draft.sensitivity === opt.key}
                className={"seg-btn" + (draft.sensitivity === opt.key ? " seg-btn-active" : "")}
                onClick={() => setDraft({ ...draft, sensitivity: opt.key })}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="filter-row filter-actions">
        <Button theme="primary" icon={<SearchIcon />} data-testid="filter-apply" onClick={() => props.onApply(draft)}>
          查询
        </Button>
        <Button variant="outline" data-testid="filter-reset" onClick={() => props.onApply(defaultFilter())}>
          重置
        </Button>
        <span className="filter-hint">时间按北京时间（UTC+8）切日；导出的审批在页面下方「导出审批」查看。</span>
      </div>
    </section>
  );
}
