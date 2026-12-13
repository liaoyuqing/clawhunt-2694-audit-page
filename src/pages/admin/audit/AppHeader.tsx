export function AppHeader({ role }: { role: "auditor" | "viewer" }) {
  return (
    <header className="app-header">
      <div className="brand">
        <span className="brand-mark">MS</span>
        <span className="brand-name">会员空间平台</span>
        <span className="brand-sub">工作台</span>
      </div>
      <nav className="breadcrumb" aria-label="面包屑">
        <span>数据与权限</span>
        <span className="sep">/</span>
        <span className="current">审计日志</span>
      </nav>
      <div className="user-chip" data-testid="user-chip">
        <span className="avatar">{role === "auditor" ? "林" : "访"}</span>
        <span>{role === "auditor" ? "林一舟 · 合规审计" : "访客账号 · 无审计权限"}</span>
      </div>
    </header>
  );
}
