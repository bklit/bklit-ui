"use client";

import { type ReactNode, useEffect, useState } from "react";
import { commandTabsListClassName } from "@/components/docs/package-manager-tabs";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const STORAGE_KEY = "bklit-install-type";

/** `cli` is the shadcn CLI; the value predates the Bklit CLI and is saved in visitors' browsers. */
export type InstallTab = "cli" | "bklit" | "manual";

function isInstallTab(value: string | null): value is InstallTab {
  return value === "cli" || value === "bklit" || value === "manual";
}

interface CodeTabsProps {
  children: ReactNode;
  defaultValue?: InstallTab;
  onTabChange?: (tab: InstallTab) => void;
}

export function CodeTabs({
  children,
  defaultValue = "cli",
  onTabChange,
}: CodeTabsProps) {
  const [value, setValue] = useState<string>(defaultValue);

  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (isInstallTab(stored)) {
      setValue(stored);
      onTabChange?.(stored);
    }
  }, [onTabChange]);

  const handleValueChange = (newValue: string) => {
    setValue(newValue);
    localStorage.setItem(STORAGE_KEY, newValue);
    if (isInstallTab(newValue)) {
      onTabChange?.(newValue);
    }
  };

  return (
    <Tabs className="mt-6" onValueChange={handleValueChange} value={value}>
      <TabsList className={commandTabsListClassName}>
        <TabsTrigger className="rounded-lg" value="cli">
          shadcn CLI
        </TabsTrigger>
        <TabsTrigger className="rounded-lg" value="bklit">
          Bklit CLI
        </TabsTrigger>
        <TabsTrigger className="rounded-lg" value="manual">
          Manual
        </TabsTrigger>
      </TabsList>
      {children}
    </Tabs>
  );
}

export function CodeTabsContent({
  value,
  children,
}: {
  value: InstallTab;
  children: ReactNode;
}) {
  return <TabsContent value={value}>{children}</TabsContent>;
}
