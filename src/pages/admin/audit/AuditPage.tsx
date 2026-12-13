import { AppHeader } from "./AppHeader";
import { AuditListPage } from "./AuditListPage";
import { ForbiddenPage } from "./ForbiddenPage";

export function AuditPage() {
  const params = new URLSearchParams(window.location.search);
  const role = params.get("role") === "viewer" ? "viewer" : "auditor";
  return (
    <div className="app">
      <AppHeader role={role} />
      {role === "auditor" ? <AuditListPage /> : <ForbiddenPage />}
    </div>
  );
}
