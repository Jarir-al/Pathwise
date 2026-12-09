"use client";

import React, { useSyncExternalStore } from "react";
import { useTheme } from "next-themes";
import { Moon, Sun, Laptop } from "lucide-react";

const emptySubscribe = () => () => {};

export default function SettingsPage() {
  const { theme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      <div>
        <h1 className="text-3xl text-foreground">Settings</h1>
        <p className="text-xs text-muted-foreground mt-1">
          Manage your application preferences and appearance.
        </p>
      </div>

      <div className="rounded-lg border border-border bg-card text-card-foreground p-6 space-y-4">
        <div>
          <h2 className="text-lg text-foreground">Appearance</h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Select your preferred interface theme.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {(
            [
              { id: "light", label: "Light", desc: "Crisp, clean theme", Icon: Sun },
              { id: "dark", label: "Dark", desc: "Low-light theme", Icon: Moon },
              { id: "system", label: "System", desc: "Syncs with OS settings", Icon: Laptop },
            ] as const
          ).map(({ id, label, desc, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTheme(id)}
              className={`flex items-center gap-3 rounded-lg border p-4 text-left cursor-pointer ${
                mounted && theme === id
                  ? "border-primary bg-muted text-foreground"
                  : "border-border bg-background hover:bg-muted text-muted-foreground hover:text-foreground"
              }`}
            >
              <Icon className="h-5 w-5 text-foreground" />
              <div>
                <p className="text-sm text-foreground">{label}</p>
                <p className="text-xs text-muted-foreground">{desc}</p>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
