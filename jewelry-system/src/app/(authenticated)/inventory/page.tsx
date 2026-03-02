"use client";

import { useEffect, useState, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import {
  Plus,
  Search,
  Filter,
  Edit2,
  Trash2,
  Eye,
  Link as LinkIcon,
  Download,
  Package,
} from "lucide-react";
import StatusBadge from "@/components/StatusBadge";
import Pagination from "@/components/Pagination";
import Modal from "@/components/Modal";
import { ITEM_CATEGORIES } from "@/lib/barcode";

interface Item {
  id: string;
  barcode: string;
  itemType: string;
  category: string;
  weight: number;
  material: string;
  stoneType: string | null;
  purchaseCost: number;
  sellingPrice: number;
  status: string;
  notes: string | null;
  parentFsetId: string | null;
  parentFset: { barcode: string; id: string } | null;
  fsetChildren: Array<{ id: string; barcode: string; status: string; itemType: string }>;
  createdAt: string;
}

interface PaginationData {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export default function InventoryPage() {
  const searchParams = useSearchParams();
  const [items, setItems] = useState<Item[]>([]);
  const [pagination, setPagination] = useState<PaginationData>({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 0,
  });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [showAddModal, setShowAddModal] = useState(
    searchParams.get("action") === "add"
  );
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedItem, setSelectedItem] = useState<Item | null>(null);
  const [error, setError] = useState("");
  const [formData, setFormData] = useState({
    barcode: "",
    category: "Gold",
    weight: "",
    material: "Gold",
    stoneType: "",
    purchaseCost: "",
    sellingPrice: "",
    parentFsetId: "",
    notes: "",
  });
  const [fsets, setFsets] = useState<Item[]>([]);

  const fetchItems = useCallback(async (page = 1) => {
    setLoading(true);
    const params = new URLSearchParams({
      page: String(page),
      limit: "20",
    });
    if (search) params.set("search", search);
    if (statusFilter) params.set("status", statusFilter);
    if (typeFilter) params.set("itemType", typeFilter);

    const res = await fetch(`/api/inventory?${params}`);
    const data = await res.json();
    setItems(data.items);
    setPagination(data.pagination);
    setLoading(false);
  }, [search, statusFilter, typeFilter]);

  const fetchFsets = async () => {
    const res = await fetch("/api/inventory?itemType=FSET&limit=100");
    const data = await res.json();
    setFsets(data.items.filter((i: Item) => i.status === "AVAILABLE"));
  };

  useEffect(() => {
    fetchItems();
    fetchFsets();
  }, [fetchItems]);

  const resetForm = () => {
    setFormData({
      barcode: "",
      category: "Gold",
      weight: "",
      material: "Gold",
      stoneType: "",
      purchaseCost: "",
      sellingPrice: "",
      parentFsetId: "",
      notes: "",
    });
    setError("");
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    try {
      const res = await fetch("/api/inventory", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error);
        return;
      }
      setShowAddModal(false);
      resetForm();
      fetchItems(pagination.page);
    } catch {
      setError("Failed to add item");
    }
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedItem) return;
    setError("");
    try {
      const res = await fetch(`/api/inventory/${selectedItem.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category: formData.category,
          weight: formData.weight,
          material: formData.material,
          stoneType: formData.stoneType || null,
          purchaseCost: formData.purchaseCost,
          sellingPrice: formData.sellingPrice,
          parentFsetId: formData.parentFsetId || null,
          notes: formData.notes || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error);
        return;
      }
      setShowEditModal(false);
      resetForm();
      fetchItems(pagination.page);
    } catch {
      setError("Failed to update item");
    }
  };

  const handleDelete = async (item: Item) => {
    if (!confirm(`Delete item ${item.barcode}? This cannot be undone.`)) return;
    try {
      const res = await fetch(`/api/inventory/${item.id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const data = await res.json();
        alert(data.error);
        return;
      }
      fetchItems(pagination.page);
    } catch {
      alert("Failed to delete item");
    }
  };

  const openEdit = (item: Item) => {
    setSelectedItem(item);
    setFormData({
      barcode: item.barcode,
      category: item.category,
      weight: String(item.weight),
      material: item.material,
      stoneType: item.stoneType || "",
      purchaseCost: String(item.purchaseCost),
      sellingPrice: String(item.sellingPrice),
      parentFsetId: item.parentFsetId || "",
      notes: item.notes || "",
    });
    setShowEditModal(true);
  };

  const openDetail = (item: Item) => {
    setSelectedItem(item);
    setShowDetailModal(true);
  };

  const ItemForm = ({ onSubmit, isEdit }: { onSubmit: (e: React.FormEvent) => void; isEdit?: boolean }) => (
    <form onSubmit={onSubmit} className="space-y-4">
      {error && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
          {error}
        </div>
      )}
      {!isEdit && (
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Barcode *
          </label>
          <input
            type="text"
            value={formData.barcode}
            onChange={(e) =>
              setFormData({ ...formData, barcode: e.target.value.toUpperCase() })
            }
            className="input-field"
            placeholder="e.g., RNG001, FSET001, FSETN001"
            required
          />
          <p className="text-xs text-gray-400 mt-1">
            Prefixes: RNG, BRL, NKL, EAR, FSET, FSETN, FSETB, FSETE, FSETR
          </p>
        </div>
      )}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Category
          </label>
          <select
            value={formData.category}
            onChange={(e) => setFormData({ ...formData, category: e.target.value })}
            className="input-field"
          >
            <option value="Gold">Gold</option>
            <option value="Diamond">Diamond</option>
            <option value="Mixed">Mixed</option>
            <option value="Silver">Silver</option>
            <option value="Platinum">Platinum</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Material
          </label>
          <input
            type="text"
            value={formData.material}
            onChange={(e) => setFormData({ ...formData, material: e.target.value })}
            className="input-field"
            placeholder="e.g., 18K Gold"
          />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Weight (g)
          </label>
          <input
            type="number"
            step="0.01"
            value={formData.weight}
            onChange={(e) => setFormData({ ...formData, weight: e.target.value })}
            className="input-field"
            placeholder="0.00"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Stone Type
          </label>
          <input
            type="text"
            value={formData.stoneType}
            onChange={(e) =>
              setFormData({ ...formData, stoneType: e.target.value })
            }
            className="input-field"
            placeholder="e.g., Diamond, Ruby"
          />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Purchase Cost ($)
          </label>
          <input
            type="number"
            step="0.01"
            value={formData.purchaseCost}
            onChange={(e) =>
              setFormData({ ...formData, purchaseCost: e.target.value })
            }
            className="input-field"
            placeholder="0.00"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Selling Price ($)
          </label>
          <input
            type="number"
            step="0.01"
            value={formData.sellingPrice}
            onChange={(e) =>
              setFormData({ ...formData, sellingPrice: e.target.value })
            }
            className="input-field"
            placeholder="0.00"
          />
        </div>
      </div>
      {fsets.length > 0 && (
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Link to Full Set (FSET)
          </label>
          <select
            value={formData.parentFsetId}
            onChange={(e) =>
              setFormData({ ...formData, parentFsetId: e.target.value })
            }
            className="input-field"
          >
            <option value="">None</option>
            {fsets.map((fset) => (
              <option key={fset.id} value={fset.id}>
                {fset.barcode} - {fset.category}
              </option>
            ))}
          </select>
        </div>
      )}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Notes
        </label>
        <textarea
          value={formData.notes}
          onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
          className="input-field"
          rows={2}
          placeholder="Additional notes..."
        />
      </div>
      <button type="submit" className="btn-primary w-full">
        {isEdit ? "Update Item" : "Add Item"}
      </button>
    </form>
  );

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Inventory</h1>
          <p className="text-gray-500 mt-1">
            {pagination.total} total items
          </p>
        </div>
        <div className="flex gap-3">
          <a href="/api/export?type=inventory" className="btn-secondary flex items-center gap-2">
            <Download className="w-4 h-4" /> Export CSV
          </a>
          <button
            onClick={() => {
              resetForm();
              setShowAddModal(true);
            }}
            className="btn-primary flex items-center gap-2"
          >
            <Plus className="w-4 h-4" /> Add Item
          </button>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="card mb-6">
        <div className="flex flex-wrap gap-4">
          <div className="flex-1 min-w-[200px]">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by barcode..."
                className="input-field pl-10"
              />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-gray-400" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="input-field"
            >
              <option value="">All Status</option>
              <option value="AVAILABLE">Available</option>
              <option value="SOLD">Sold</option>
              <option value="RESERVED">Reserved</option>
              <option value="PARTIALLY_SOLD">Partially Sold</option>
            </select>
          </div>
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="input-field"
          >
            <option value="">All Types</option>
            {ITEM_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Items Table */}
      <div className="card overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center h-32">
            <div className="w-8 h-8 border-4 border-amber-600 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : items.length === 0 ? (
          <div className="text-center py-12 text-gray-400">
            <Package className="w-12 h-12 mx-auto mb-3 opacity-50" />
            <p>No items found</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 border-b">
                  <th className="text-left px-4 py-3 font-medium text-gray-500">
                    Barcode
                  </th>
                  <th className="text-left px-4 py-3 font-medium text-gray-500">
                    Type
                  </th>
                  <th className="text-left px-4 py-3 font-medium text-gray-500">
                    Category
                  </th>
                  <th className="text-left px-4 py-3 font-medium text-gray-500">
                    Weight
                  </th>
                  <th className="text-left px-4 py-3 font-medium text-gray-500">
                    Price
                  </th>
                  <th className="text-left px-4 py-3 font-medium text-gray-500">
                    Status
                  </th>
                  <th className="text-left px-4 py-3 font-medium text-gray-500">
                    FSET
                  </th>
                  <th className="text-right px-4 py-3 font-medium text-gray-500">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {items.map((item) => (
                  <tr key={item.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-mono font-medium">
                      {item.barcode}
                    </td>
                    <td className="px-4 py-3">{item.itemType}</td>
                    <td className="px-4 py-3">{item.category}</td>
                    <td className="px-4 py-3">{item.weight}g</td>
                    <td className="px-4 py-3">
                      ${item.sellingPrice.toLocaleString()}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={item.status} />
                    </td>
                    <td className="px-4 py-3">
                      {item.parentFset ? (
                        <span className="text-xs text-amber-600 flex items-center gap-1">
                          <LinkIcon className="w-3 h-3" />
                          {item.parentFset.barcode}
                        </span>
                      ) : item.fsetChildren?.length > 0 ? (
                        <span className="text-xs text-purple-600">
                          {item.fsetChildren.length} children
                        </span>
                      ) : (
                        "-"
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => openDetail(item)}
                          className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-blue-600"
                          title="View details"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => openEdit(item)}
                          className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-amber-600"
                          title="Edit"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(item)}
                          className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-red-600"
                          title="Delete"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination
          page={pagination.page}
          totalPages={pagination.totalPages}
          onPageChange={(p) => fetchItems(p)}
        />
      </div>

      {/* Add Modal */}
      <Modal
        isOpen={showAddModal}
        onClose={() => {
          setShowAddModal(false);
          resetForm();
        }}
        title="Add New Item"
      >
        <ItemForm onSubmit={handleAdd} />
      </Modal>

      {/* Edit Modal */}
      <Modal
        isOpen={showEditModal}
        onClose={() => {
          setShowEditModal(false);
          resetForm();
        }}
        title={`Edit ${selectedItem?.barcode}`}
      >
        <ItemForm onSubmit={handleEdit} isEdit />
      </Modal>

      {/* Detail Modal */}
      <Modal
        isOpen={showDetailModal}
        onClose={() => setShowDetailModal(false)}
        title={`Item Details: ${selectedItem?.barcode}`}
      >
        {selectedItem && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-xs text-gray-400">Barcode</p>
                <p className="font-mono font-medium">{selectedItem.barcode}</p>
              </div>
              <div>
                <p className="text-xs text-gray-400">Type</p>
                <p>{selectedItem.itemType}</p>
              </div>
              <div>
                <p className="text-xs text-gray-400">Category</p>
                <p>{selectedItem.category}</p>
              </div>
              <div>
                <p className="text-xs text-gray-400">Material</p>
                <p>{selectedItem.material}</p>
              </div>
              <div>
                <p className="text-xs text-gray-400">Weight</p>
                <p>{selectedItem.weight}g</p>
              </div>
              <div>
                <p className="text-xs text-gray-400">Stone</p>
                <p>{selectedItem.stoneType || "None"}</p>
              </div>
              <div>
                <p className="text-xs text-gray-400">Purchase Cost</p>
                <p>${selectedItem.purchaseCost.toLocaleString()}</p>
              </div>
              <div>
                <p className="text-xs text-gray-400">Selling Price</p>
                <p className="font-semibold text-green-600">
                  ${selectedItem.sellingPrice.toLocaleString()}
                </p>
              </div>
              <div>
                <p className="text-xs text-gray-400">Status</p>
                <StatusBadge status={selectedItem.status} />
              </div>
              <div>
                <p className="text-xs text-gray-400">Added</p>
                <p className="text-sm">
                  {new Date(selectedItem.createdAt).toLocaleDateString()}
                </p>
              </div>
            </div>
            {selectedItem.parentFset && (
              <div className="bg-amber-50 rounded-lg p-3">
                <p className="text-xs text-amber-600 font-medium">
                  Part of Full Set
                </p>
                <p className="font-mono text-sm">
                  {selectedItem.parentFset.barcode}
                </p>
              </div>
            )}
            {selectedItem.fsetChildren && selectedItem.fsetChildren.length > 0 && (
              <div className="bg-purple-50 rounded-lg p-3">
                <p className="text-xs text-purple-600 font-medium mb-2">
                  Full Set Components
                </p>
                <div className="space-y-1">
                  {selectedItem.fsetChildren.map((child) => (
                    <div
                      key={child.id}
                      className="flex items-center justify-between text-sm"
                    >
                      <span className="font-mono">{child.barcode}</span>
                      <StatusBadge status={child.status} />
                    </div>
                  ))}
                </div>
              </div>
            )}
            {selectedItem.notes && (
              <div>
                <p className="text-xs text-gray-400">Notes</p>
                <p className="text-sm">{selectedItem.notes}</p>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
