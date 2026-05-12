"use client";

import { useRouter } from "next/navigation";
import toast from "react-hot-toast";

export function RemoveUserButton({ userId, userName }) {
  const router = useRouter();

  const handleRemove = async () => {
    if (!confirm(`Remove ${userName}? This will deactivate their account.`)) return;

    const res = await fetch(`/api/users/${userId}`, { method: "DELETE" });
    if (!res.ok) { toast.error("Failed to remove user"); return; }
    toast.success(`${userName} has been removed`);
    router.refresh();
  };

  return (
    <button onClick={handleRemove} className="text-xs text-red-500 hover:underline">
      Remove
    </button>
  );
}
