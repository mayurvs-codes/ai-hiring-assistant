"use client";

import { useEffect, useRef, type KeyboardEvent, type ReactNode } from "react";
import { Icon, type IconName } from "./Icons";

export interface TabDef<Id extends string> {
  id: Id;
  label: string;
  /** Small marker shown before the label. */
  icon: IconName;
  /** Why the tab cannot be opened yet. Present means locked. */
  lockedReason?: string;
  /** Short count or status shown after the label. */
  badge?: string;
}

interface TabBarProps<Id extends string> {
  tabs: readonly TabDef<Id>[];
  active: Id;
  onChange: (id: Id) => void;
  label: string;
}

export const tabId = (id: string) => `tab-${id}`;
export const panelId = (id: string) => `panel-${id}`;

/** Horizontal tab bar with arrow-key navigation. Locked tabs are skipped and explain themselves on hover. */
export function TabBar<Id extends string>({ tabs, active, onChange, label }: TabBarProps<Id>) {
  const refs = useRef(new Map<Id, HTMLButtonElement>());

  // On a narrow screen the bar scrolls sideways, so keep the open tab in view.
  useEffect(() => {
    refs.current.get(active)?.scrollIntoView({ inline: "nearest", block: "nearest" });
  }, [active]);

  function move(from: number, step: 1 | -1) {
    for (let i = 1; i <= tabs.length; i++) {
      const next = tabs[(from + step * i + tabs.length * i) % tabs.length];
      if (!next.lockedReason) {
        onChange(next.id);
        refs.current.get(next.id)?.focus();
        return;
      }
    }
  }

  function onKeyDown(event: KeyboardEvent, index: number) {
    if (event.key === "ArrowRight") move(index, 1);
    else if (event.key === "ArrowLeft") move(index, -1);
    else return;
    event.preventDefault();
  }

  return (
    <div className="sticky top-0 z-20 border-b border-line bg-surface/85 backdrop-blur">
      <div
        role="tablist"
        aria-label={label}
        className="mx-auto flex w-full max-w-6xl gap-1 overflow-x-auto px-0 sm:px-2"
      >
        {tabs.map((tab, index) => {
          const selected = tab.id === active;
          const locked = Boolean(tab.lockedReason);
          return (
            <button
              key={tab.id}
              ref={(node) => {
                if (node) refs.current.set(tab.id, node);
                else refs.current.delete(tab.id);
              }}
              id={tabId(tab.id)}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls={panelId(tab.id)}
              aria-disabled={locked}
              tabIndex={selected ? 0 : -1}
              title={tab.lockedReason}
              onClick={() => !locked && onChange(tab.id)}
              onKeyDown={(e) => onKeyDown(e, index)}
              className={`group relative flex shrink-0 items-center gap-2 px-4 py-3.5 text-sm font-medium transition-colors ${
                selected ? "text-accent" : locked ? "cursor-not-allowed text-muted opacity-50" : "text-muted hover:text-foreground"
              }`}
            >
              <span className={`transition-transform ${locked ? "" : "group-hover:scale-110"}`}>
                <Icon name={locked ? "lock" : tab.icon} className="h-[18px] w-[18px]" />
              </span>
              {tab.label}
              {tab.badge && !locked && (
                <span key={tab.badge} className="pop-in rounded-full bg-accent-soft px-2 py-0.5 text-xs font-semibold text-accent-strong">
                  {tab.badge}
                </span>
              )}
              {selected && <span aria-hidden="true" className="tab-underline absolute inset-x-3 bottom-0 h-0.5 rounded-full bg-accent" />}
            </button>
          );
        })}
      </div>
    </div>
  );
}

interface TabPanelProps {
  id: string;
  active: boolean;
  children: ReactNode;
}

/** Stays mounted while hidden so typed input and results survive a trip to another tab. */
export function TabPanel({ id, active, children }: TabPanelProps) {
  return (
    <section
      role="tabpanel"
      id={panelId(id)}
      aria-labelledby={tabId(id)}
      hidden={!active}
      className={active ? "panel-enter" : undefined}
    >
      {children}
    </section>
  );
}
