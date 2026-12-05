"use client";

import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";

export function LogoutButton() {
  const { user, signOut } = useAuth();
  const router = useRouter();

  if (!user) return null;

  function handleLogout() {
    signOut();
    router.replace("/login?signedOut=1");
  }

  return (
    <div className="space-y-2">
      <div className="truncate text-xs">
        <p className="font-medium text-slate-900 truncate">{user.fullName}</p>
        <p className="text-[11px] text-slate-500 truncate">{user.email}</p>
      </div>
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={handleLogout}
        className="w-full justify-start text-xs"
      >
        <LogOut className="mr-1.5 h-3.5 w-3.5" />
        Sign Out
      </Button>
    </div>
  );
}
