"use client";

import { useEffect, useState, useCallback } from "react";
import { FileText, Filter } from "lucide-react";
import Pagination from "@/components/Pagination";
import { format } from "date-fns";

interface AuditLog {
  id: string;
  action: string;
  entity: string;
  entityId: string | null;
  details: string | null;
  createdAt: string;
  user: { name: string; username: string } | null;
}

interface PaginationData {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

const ACTION_COLORS: Record<string, string> = {
  ITEM_CREATED: "bg-green-100 text-green-700",
  ITEM_SOLD: "bg-blue-100 text-blue-700",
  ITEM_EDITED: "bg-amber-100 text-amber-700",
  ITEM_DELETED: "bg-red-100 text-red-700",
  USER_LOGIN: "bg-purple-100 text-purple-700",
  USER_LOGOUT: "bg-gray-100 text-gray-700",
  USER_CREATED: "bg-indigo-100 text-indigo-700",
  SALE_CREATED: "bg-emerald-100 text-emerald-700",
  SETTING_CHANGED: "bg-orange-100 text-orange-700",
};

export default function AuditPage() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [pagination, setPagination] = useState<PaginationData>({
    page: 1,
    limit: 50,
    total: 0,
    totalPages: 0,
  });
  const [loading, setLoading] = useState(true);
  const [actionFilter, setActionFilter] = useState("");

  const fetchLogs = useCallback(async (page = 1) => {
    setLoading(true);
    const params = new URLSearchParams({
      page: String(page),
      limit: "50",
    });
    if (actionFilter) params.set("action", actionFilter);

    const res = await fetch(`/api/audit?${params}`);
    const data = await res.json();
    setLogs(data.logs);
    setPagination(data.pagination);
    setLoading(false);
  }, [actionFilter]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Audit Log</h1>
        <p className="text-gray-500 mt-1">
          Track all system actions and changes
        </p>
      </div>

      <div className="card mb-6">
        <div className="flex items-center gap-4">
          <Filter className="w-4 h-4 text-gray-400" />
          <select
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            className="input-field max-w-xs"
          >
            <option value="">All Actions</option>
            <option value="ITEM_CREATED">Item Created</option>
            <option value="ITEM_SOLD">Item Sold</option>
            <option value="ITEM_EDITED">Item Edited</option>
            <option value="ITEM_DELETED">Item Deleted</option>
            <option value="SALE_CREATED">Sale Created</option>
            <option value="USER_LOGIN">User Login</option>
            <option value="USER_CREATED">User Created</option>
            <option value="SETTING_CHANGED">Setting Changed</option>
          </select>
        </div>
      </div>

      <div className="card overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center h-32">
            <div className="w-8 h-8 border-4 border-amber-600 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : logs.length === 0 ? (
          <div className="text-center py-12 text-gray-400">
            <FileText className="w-12 h-12 mx-auto mb-3 opacity-50" />
            <p>No audit logs found</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {logs.map((log) => (
              <div key={log.id} className="px-4 py-3 hover:bg-gray-50">
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-3">
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                        ACTION_COLORS[log.action] || "bg-gray-100 text-gray-700"
                      }`}
                    >
                      {log.action}
                    </span>
                    <div>
                      <p className="text-sm">
                        <span className="font-medium">
                          {log.user?.name || "System"}
                        </span>
                        {" "}
                        <span className="text-gray-500">
                          performed{" "}
                          <span className="text-gray-700">{log.action}</span> on{" "}
                          <span className="text-gray-700">{log.entity}</span>
                          {log.entityId && (
                            <span className="font-mono text-xs ml-1">
                              ({log.entityId.slice(0, 8)}...)
                            </span>
                          )}
                        </span>
                      </p>
                      {log.details && (
                        <p className="text-xs text-gray-400 mt-1 font-mono break-all">
                          {log.details.length > 200
                            ? log.details.slice(0, 200) + "..."
                            : log.details}
                        </p>
                      )}
                    </div>
                  </div>
                  <span className="text-xs text-gray-400 whitespace-nowrap ml-4">
                    {format(new Date(log.createdAt), "MMM d, h:mm a")}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
        <Pagination
          page={pagination.page}
          totalPages={pagination.totalPages}
          onPageChange={(p) => fetchLogs(p)}
        />
      </div>
    </div>
  );
}
