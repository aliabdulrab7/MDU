"use client";

interface StatusBadgeProps {
  status: string;
}

export default function StatusBadge({ status }: StatusBadgeProps) {
  const styles: Record<string, string> = {
    AVAILABLE: "badge-available",
    SOLD: "badge-sold",
    RESERVED: "badge-reserved",
    PARTIALLY_SOLD: "badge-partial",
  };

  return (
    <span className={styles[status] || "badge-available"}>
      {status.replace("_", " ")}
    </span>
  );
}
