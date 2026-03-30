import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import {
  awardCoins as apiAwardCoins,
  applyEconomyTemplate,
  getEconomyRuntime,
  getEconomyTemplates,
  flushQueuedEconomyEvents,
  saveEconomyTemplate as apiSaveTemplate,
  setEconomyConfig as apiSetConfig,
  setShop as apiSetShop,
  type AwardCoinsArgs,
} from "./api";
import {
  DEFAULT_ECONOMY_CONFIG,
  DEFAULT_SHOP_ITEMS,
  type EconomyClassSettings,
  type EconomyConfig,
  type EconomyTemplateMeta,
  type ShopItem,
} from "./types";

interface EconomyContextValue {
  config: EconomyConfig;
  shop: ShopItem[];
  templates: EconomyTemplateMeta[];
  classKey: string;
  activeTemplateId: string;
  classSettings: EconomyClassSettings | null;
  isLoaded: boolean;
  isEconomyEnabled: boolean;
  manualQuickAwardEnabled: boolean;
  overlayOpen: boolean;
  openOverlay: () => void;
  closeOverlay: () => void;
  awardCoins: (args: AwardCoinsArgs) => Promise<void>;
  saveConfig: (cfg: EconomyConfig) => Promise<void>;
  saveShop: (items: ShopItem[]) => Promise<void>;
  saveTemplate: (template: EconomyTemplateMeta & { config: EconomyConfig; shop: ShopItem[] }) => Promise<void>;
  applyTemplate: (templateId: string) => Promise<void>;
  refresh: () => void;
}

const EconomyContext = createContext<EconomyContextValue | null>(null);

export function EconomyProvider({ children }: { children: ReactNode }) {
  const [config, setConfig] = useState<EconomyConfig>(DEFAULT_ECONOMY_CONFIG);
  const [shop, setShop] = useState<ShopItem[]>(DEFAULT_SHOP_ITEMS);
  const [templates, setTemplates] = useState<EconomyTemplateMeta[]>([]);
  const [classKey, setClassKey] = useState("default");
  const [activeTemplateId, setActiveTemplateId] = useState("starter-bank");
  const [classSettings, setClassSettings] = useState<EconomyClassSettings | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [overlayOpen, setOverlayOpen] = useState(false);
  const [rev, setRev] = useState(0);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const [runtime, templateIndex] = await Promise.all([
          getEconomyRuntime(),
          getEconomyTemplates(),
        ]);
        if (cancelled) return;
        setConfig(runtime.config);
        setShop(runtime.shop);
        setTemplates(templateIndex);
        setClassKey(runtime.classKey);
        setActiveTemplateId(runtime.templateId);
        setClassSettings(runtime.classSettings);
        void flushQueuedEconomyEvents();
      } catch {
        // fall back to defaults silently
      } finally {
        if (!cancelled) setIsLoaded(true);
      }
    }
    load();
    return () => { cancelled = true; };
  }, [rev]);

  const refresh = useCallback(() => setRev((r) => r + 1), []);

  const awardCoins = useCallback(async (args: AwardCoinsArgs) => {
    await apiAwardCoins(args);
  }, []);

  const saveConfig = useCallback(async (cfg: EconomyConfig) => {
    await apiSetConfig(cfg);
    setConfig(cfg);
  }, []);

  const saveShop = useCallback(async (items: ShopItem[]) => {
    await apiSetShop(items);
    setShop(items);
  }, []);

  const saveTemplate = useCallback(async (template: EconomyTemplateMeta & { config: EconomyConfig; shop: ShopItem[] }) => {
    await apiSaveTemplate(template);
    setTemplates((prev) => {
      const next = prev.filter((entry) => entry.id !== template.id);
      next.push({
        id: template.id,
        name: template.name,
        description: template.description,
        stageLabel: template.stageLabel,
        isStarter: template.isStarter,
        schemaVersion: 1,
        updatedAt: template.updatedAt,
      });
      return next;
    });
  }, []);

  const applyTemplate = useCallback(async (templateId: string) => {
    await applyEconomyTemplate(templateId);
    setActiveTemplateId(templateId);
    setRev((r) => r + 1);
  }, []);

  return (
    <EconomyContext.Provider
      value={{
        config,
        shop,
        templates,
        classKey,
        activeTemplateId,
        classSettings,
        isLoaded,
        isEconomyEnabled: config.enabled,
        manualQuickAwardEnabled: config.enabled && config.integrations.manualQuickAwardEnabled,
        overlayOpen,
        openOverlay: () => {
          if (!config.enabled || !config.integrations.manualQuickAwardEnabled) return;
          setOverlayOpen(true);
        },
        closeOverlay: () => setOverlayOpen(false),
        awardCoins,
        saveConfig,
        saveShop,
        saveTemplate,
        applyTemplate,
        refresh,
      }}
    >
      {children}
    </EconomyContext.Provider>
  );
}

export function useEconomy(): EconomyContextValue {
  const ctx = useContext(EconomyContext);
  if (!ctx) throw new Error("useEconomy must be used inside EconomyProvider");
  return ctx;
}
