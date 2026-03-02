"use client";

import { useEffect, useState } from "react";
import { Settings, Save, Plus, UserPlus } from "lucide-react";
import Modal from "@/components/Modal";

export default function SettingsPage() {
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  const [showUserModal, setShowUserModal] = useState(false);
  const [userForm, setUserForm] = useState({
    username: "",
    password: "",
    name: "",
    role: "STAFF",
  });

  useEffect(() => {
    fetch("/api/settings")
      .then((res) => res.json())
      .then((data) => setSettings(data.settings))
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async () => {
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const res = await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ settings }),
      });
      if (!res.ok) {
        const data = await res.json();
        setError(data.error);
        return;
      }
      setSuccess("Settings saved successfully");
      setTimeout(() => setSuccess(""), 3000);
    } catch {
      setError("Failed to save settings");
    } finally {
      setSaving(false);
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(userForm),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error);
        return;
      }
      setShowUserModal(false);
      setUserForm({ username: "", password: "", name: "", role: "STAFF" });
      setSuccess(`User ${data.user.username} created`);
      setTimeout(() => setSuccess(""), 3000);
    } catch {
      setError("Failed to create user");
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-4 border-amber-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Settings</h1>
          <p className="text-gray-500 mt-1">
            Configure system preferences and manage users
          </p>
        </div>
        <button
          onClick={handleSave}
          disabled={saving}
          className="btn-primary flex items-center gap-2"
        >
          <Save className="w-4 h-4" />
          {saving ? "Saving..." : "Save Settings"}
        </button>
      </div>

      {success && (
        <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-lg text-green-700 text-sm">
          {success}
        </div>
      )}
      {error && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* General Settings */}
        <div className="card">
          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <Settings className="w-5 h-5 text-amber-600" />
            General
          </h3>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Store Name
              </label>
              <input
                type="text"
                value={settings.storeName || ""}
                onChange={(e) =>
                  setSettings({ ...settings, storeName: e.target.value })
                }
                className="input-field"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Currency
              </label>
              <select
                value={settings.currency || "USD"}
                onChange={(e) =>
                  setSettings({ ...settings, currency: e.target.value })
                }
                className="input-field"
              >
                <option value="USD">USD ($)</option>
                <option value="EUR">EUR</option>
                <option value="GBP">GBP</option>
                <option value="AED">AED</option>
                <option value="SAR">SAR</option>
                <option value="KWD">KWD</option>
              </select>
            </div>
            <div>
              <label className="flex items-center gap-2 text-sm font-medium text-gray-700">
                <input
                  type="checkbox"
                  checked={settings.enableFsetLogic === "true"}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      enableFsetLogic: String(e.target.checked),
                    })
                  }
                  className="rounded border-gray-300 text-amber-600 focus:ring-amber-500"
                />
                Enable Full Set (FSET) Logic
              </label>
            </div>
          </div>
        </div>

        {/* VAT Settings */}
        <div className="card">
          <h3 className="text-lg font-semibold mb-4">Tax / VAT</h3>
          <div className="space-y-4">
            <div>
              <label className="flex items-center gap-2 text-sm font-medium text-gray-700">
                <input
                  type="checkbox"
                  checked={settings.vatEnabled === "true"}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      vatEnabled: String(e.target.checked),
                    })
                  }
                  className="rounded border-gray-300 text-amber-600 focus:ring-amber-500"
                />
                Enable VAT
              </label>
            </div>
            {settings.vatEnabled === "true" && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  VAT Rate (%)
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={settings.vatRate || "0"}
                  onChange={(e) =>
                    setSettings({ ...settings, vatRate: e.target.value })
                  }
                  className="input-field"
                />
              </div>
            )}
          </div>
        </div>

        {/* Barcode Prefixes */}
        <div className="card">
          <h3 className="text-lg font-semibold mb-4">Barcode Prefixes</h3>
          <div className="bg-gray-50 rounded-lg p-4">
            <div className="grid grid-cols-3 gap-2 text-sm">
              <div className="font-medium text-gray-500">Prefix</div>
              <div className="font-medium text-gray-500 col-span-2">
                Item Type
              </div>
              {[
                ["RNG", "Ring"],
                ["BRL", "Bracelet"],
                ["NKL", "Necklace"],
                ["EAR", "Earrings"],
                ["FSET", "Full Set (Parent)"],
                ["FSETN", "Full Set Necklace"],
                ["FSETB", "Full Set Bracelet"],
                ["FSETE", "Full Set Earrings"],
                ["FSETR", "Full Set Ring"],
              ].map(([prefix, type]) => (
                <div key={prefix} className="contents">
                  <div className="font-mono text-amber-600">{prefix}</div>
                  <div className="col-span-2 text-gray-700">{type}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Payment Methods */}
        <div className="card">
          <h3 className="text-lg font-semibold mb-4">Payment Methods</h3>
          <div className="space-y-2">
            {(settings.paymentMethods || "CASH,CARD,TRANSFER")
              .split(",")
              .map((method) => (
                <div
                  key={method}
                  className="flex items-center justify-between bg-gray-50 rounded-lg px-4 py-2"
                >
                  <span className="text-sm font-medium">{method}</span>
                  <span className="text-xs text-green-600">Active</span>
                </div>
              ))}
          </div>
        </div>

        {/* User Management */}
        <div className="card lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold flex items-center gap-2">
              <UserPlus className="w-5 h-5 text-amber-600" />
              User Management
            </h3>
            <button
              onClick={() => setShowUserModal(true)}
              className="btn-primary flex items-center gap-2 text-sm"
            >
              <Plus className="w-4 h-4" /> Add User
            </button>
          </div>
          <p className="text-sm text-gray-500">
            Create new user accounts with specific roles. Roles determine access
            levels: <strong>Admin</strong> has full access,{" "}
            <strong>Staff</strong> can add items and record sales,{" "}
            <strong>Viewer</strong> has read-only access.
          </p>
        </div>
      </div>

      {/* Add User Modal */}
      <Modal
        isOpen={showUserModal}
        onClose={() => setShowUserModal(false)}
        title="Create New User"
      >
        <form onSubmit={handleCreateUser} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Full Name *
            </label>
            <input
              type="text"
              value={userForm.name}
              onChange={(e) =>
                setUserForm({ ...userForm, name: e.target.value })
              }
              className="input-field"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Username *
            </label>
            <input
              type="text"
              value={userForm.username}
              onChange={(e) =>
                setUserForm({ ...userForm, username: e.target.value })
              }
              className="input-field"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Password *
            </label>
            <input
              type="password"
              value={userForm.password}
              onChange={(e) =>
                setUserForm({ ...userForm, password: e.target.value })
              }
              className="input-field"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Role
            </label>
            <select
              value={userForm.role}
              onChange={(e) =>
                setUserForm({ ...userForm, role: e.target.value })
              }
              className="input-field"
            >
              <option value="ADMIN">Admin</option>
              <option value="STAFF">Staff</option>
              <option value="VIEWER">Viewer</option>
            </select>
          </div>
          <button type="submit" className="btn-primary w-full">
            Create User
          </button>
        </form>
      </Modal>
    </div>
  );
}
