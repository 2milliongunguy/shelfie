import { useEffect, useRef, useState } from "react";
import { settingsApi } from "../../api/settings";
import { toApiError } from "../../api/errors";
import type { Settings } from "../../api/types";
import { validateSettings, type FieldErrors } from "./validation";

export const TEXT_DEBOUNCE_MS = 400;

export type PatchSettings = <S extends keyof Settings>(
  section: S,
  values: Partial<Settings[S]>,
  delayMs?: number,
) => void;

export type SaveStatus = "loading" | "saving" | "saved" | "error";

export function useSettings() {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [serverErrors, setServerErrors] = useState<FieldErrors>({});
  const [status, setStatus] = useState<SaveStatus>("loading");
  const [saveError, setSaveError] = useState<string | null>(null);

  const latest = useRef<Settings | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const saving = useRef(false);
  const dirty = useRef(false);

  async function flush() {
    if (saving.current) {
      dirty.current = true;
      return;
    }
    const snapshot = latest.current;
    if (!snapshot || Object.keys(validateSettings(snapshot)).length > 0) {
      return;
    }
    saving.current = true;
    setStatus("saving");
    try {
      await settingsApi.update(snapshot);
      setSaveError(null);
      setStatus("saved");
    } catch (error) {
      const apiError = toApiError(error);
      setServerErrors(apiError.kind === "invalid" && apiError.field ? { [apiError.field]: apiError.message } : {});
      setSaveError(apiError.message);
      setStatus("error");
    } finally {
      saving.current = false;
      if (dirty.current) {
        dirty.current = false;
        void flush();
      }
    }
  }

  function scheduleSave(delayMs: number) {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      timer.current = undefined;
      void flush();
    }, delayMs);
  }

  const patch: PatchSettings = (section, values, delayMs = 0) => {
    const current = latest.current;
    if (!current) {
      return;
    }
    const next = {
      ...current,
      [section]: { ...current[section], ...values },
    } as Settings;
    latest.current = next;
    setSettings(next);
    setServerErrors({});
    scheduleSave(delayMs);
  };

  async function reset() {
    window.clearTimeout(timer.current);
    timer.current = undefined;
    setStatus("saving");
    try {
      const defaults = await settingsApi.reset();
      latest.current = defaults;
      setSettings(defaults);
      setServerErrors({});
      setSaveError(null);
      setStatus("saved");
    } catch (error) {
      setSaveError(toApiError(error).message);
      setStatus("error");
    }
  }

  useEffect(() => {
    let cancelled = false;
    settingsApi
      .get()
      .then((loaded) => {
        if (!cancelled) {
          latest.current = loaded;
          setSettings(loaded);
          setStatus("saved");
        }
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setLoadError(toApiError(error).message);
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(
    () => () => {
      // Save a pending change if the page is left before the debounce fires.
      if (timer.current !== undefined) {
        window.clearTimeout(timer.current);
        timer.current = undefined;
        void flush();
      }
    },
    [],
  );

  const clientErrors = settings ? validateSettings(settings) : {};
  return {
    settings,
    loadError,
    errors: { ...clientErrors, ...serverErrors },
    hasErrors: Object.keys(clientErrors).length > 0,
    status,
    saveError,
    patch,
    reset,
  };
}
