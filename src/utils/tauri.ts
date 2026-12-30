export interface TauriCore {
  invoke: <T = unknown>(cmd: string, args?: Record<string, unknown>) => Promise<T>;
}

interface TauriWindow extends Window {
  __TAURI__?: {
    core: TauriCore;
  };
}

/**
 * Returns true when running inside the Tauri desktop WebView runtime.
 */
export const isTauriEnv = (): boolean => {
  if (typeof window === 'undefined') return false;
  const win = window as TauriWindow;
  return win.__TAURI__ !== undefined || window.location.protocol === 'tauri:';
};

/**
 * Invokes a native Tauri IPC command with strong return typing.
 */
export const invokeTauri = <T = unknown>(
  cmd: string,
  args?: Record<string, unknown>,
): Promise<T> => {
  const tauri = typeof window !== 'undefined' ? (window as TauriWindow).__TAURI__ : undefined;
  if (!tauri?.core?.invoke) {
    return Promise.reject(new Error('Tauri runtime is not available.'));
  }
  return tauri.core.invoke<T>(cmd, args);
};
