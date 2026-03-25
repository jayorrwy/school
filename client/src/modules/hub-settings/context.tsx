import { createContext, useContext, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";

export interface HubSettings {
  schoolName: string;
  classYear: string;
  /** Academic session e.g. 2025/26 */
  academicYear: string;
}

interface HubSettingsContextValue extends HubSettings {
  isLoading: boolean;
  isSaving: boolean;
  saveSettings: (next: HubSettings) => Promise<HubSettings>;
}

const HUB_SETTINGS_ENDPOINT = "/api/store/hub_settings";

const defaultHubSettings: HubSettings = {
  schoolName: "Ashpark Primary School",
  classYear: "P4",
  academicYear: "",
};

const HubSettingsContext = createContext<HubSettingsContextValue | null>(null);

function normalizeString(value: unknown, fallback: string): string {
  if (typeof value !== "string") return fallback;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : fallback;
}

function normalizeAcademicYear(value: unknown): string {
  if (typeof value !== "string") return "";
  return value.trim();
}

function normalizeHubSettings(value: unknown): HubSettings {
  if (!value || typeof value !== "object") return defaultHubSettings;

  const candidate = value as Partial<Record<keyof HubSettings, unknown>>;
  return {
    schoolName: normalizeString(candidate.schoolName, defaultHubSettings.schoolName),
    classYear: normalizeString(candidate.classYear, defaultHubSettings.classYear),
    academicYear: normalizeAcademicYear(candidate.academicYear),
  };
}

async function fetchHubSettings(): Promise<HubSettings> {
  const res = await fetch(HUB_SETTINGS_ENDPOINT, { credentials: "include" });

  if (res.status === 404) {
    return defaultHubSettings;
  }

  if (!res.ok) {
    const text = (await res.text()) || res.statusText;
    throw new Error(`${res.status}: ${text}`);
  }

  const data = (await res.json()) as { value?: unknown };
  return normalizeHubSettings(data.value);
}

export function HubSettingsProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: [HUB_SETTINGS_ENDPOINT],
    queryFn: fetchHubSettings,
    staleTime: Infinity,
  });

  const mutation = useMutation({
    mutationFn: async (next: HubSettings) => {
      const normalized = normalizeHubSettings(next);
      await apiRequest("PUT", HUB_SETTINGS_ENDPOINT, { value: normalized });
      return normalized;
    },
    onSuccess: (next) => {
      queryClient.setQueryData([HUB_SETTINGS_ENDPOINT], next);
    },
  });

  const settings = normalizeHubSettings(query.data);

  return (
    <HubSettingsContext.Provider
      value={{
        ...settings,
        isLoading: query.isLoading,
        isSaving: mutation.isPending,
        saveSettings: mutation.mutateAsync,
      }}
    >
      {children}
    </HubSettingsContext.Provider>
  );
}

export function useHubSettings(): HubSettingsContextValue {
  const value = useContext(HubSettingsContext);
  if (!value) {
    throw new Error("useHubSettings must be used within HubSettingsProvider");
  }
  return value;
}
