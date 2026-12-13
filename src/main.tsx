import React from "react";
import ReactDOM from "react-dom/client";
import "tdesign-react/es/style/index.css";
import "./styles.css";
import { AuditPage } from "./pages/admin/audit/AuditPage";
import { mockAuditApi } from "./mocks/auditMock";
import type { AuditStats } from "./types";

declare global {
  interface Window {
    __auditStats?: () => AuditStats;
  }
}

const root = document.getElementById("root");
if (root) {
  ReactDOM.createRoot(root).render(
    <React.StrictMode>
      <AuditPage />
    </React.StrictMode>
  );
}

window.__auditStats = () => mockAuditApi.stats();
