import { Button } from "tdesign-react";
import { LockOnIcon } from "tdesign-icons-react";

export function ForbiddenPage() {
  return (
    <main className="page forbidden-page" data-testid="forbidden-page">
      <div className="forbidden-card">
        <div className="forbidden-icon">
          <LockOnIcon size="48px" />
        </div>
        <div className="forbidden-code" data-testid="forbidden-code">403</div>
        <h1>没有访问审计日志的权限</h1>
        <p className="forbidden-desc">
          当前账号是访客角色，缺少 audit:read 权限。审计日志包含会员数据变更明细，仅向合规审计、系统管理角色开放。
        </p>
        <ul className="forbidden-list">
          <li>如果这是临时任务，请让空间管理员为你开通「合规审计」角色。</li>
          <li>权限审批通常需要 1 个工作日，审批记录可在「权限变更」页面追踪。</li>
          <li>如果你认为权限配置有误，请把本页截图发给空间管理员，并注明你的账号名。</li>
        </ul>
        <div className="forbidden-actions">
          <Button theme="primary" variant="base">返回工作台</Button>
          <Button variant="outline">查看权限说明</Button>
        </div>
        <p className="forbidden-foot">错误码 AUDIT_FORBIDDEN · 请求未到达审计查询服务</p>
      </div>
    </main>
  );
}
