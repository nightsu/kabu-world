import { RuntimeLoader } from '@rive-app/react-webgl2';
import wasm from '@rive-app/webgl2/rive.wasm?url';
import fallbackWasm from '@rive-app/webgl2/rive_fallback.wasm?url';

let runtimePromise: Promise<void> | null = null;
const bufferCache = new Map<string, Promise<ArrayBuffer>>();

export function initRiveRuntime(): Promise<void> {
  if (!runtimePromise) {
    RuntimeLoader.setWasmUrl(wasm);
    RuntimeLoader.setWasmFallbackUrl(fallbackWasm);
    runtimePromise = RuntimeLoader.awaitInstance()
      .then(() => undefined)
      .catch((error: unknown) => {
        runtimePromise = null;
        throw error;
      });
  }
  return runtimePromise;
}

export async function loadRiveBuffer(
  url: string,
  fetcher: typeof fetch = fetch,
): Promise<ArrayBuffer> {
  let pending = bufferCache.get(url);
  if (!pending) {
    pending = fetcher(url)
      .then((response) => {
        if (!response.ok) {
          throw new Error(`Failed to load Rive asset ${url} (${response.status})`);
        }
        return response.arrayBuffer();
      })
      .catch((error: unknown) => {
        bufferCache.delete(url);
        throw error;
      });
    bufferCache.set(url, pending);
  }
  const buffer = await pending;
  return buffer.slice(0);
}

export async function preloadRiveAssets(urls: readonly string[]): Promise<void> {
  await Promise.allSettled([initRiveRuntime(), ...urls.map((url) => loadRiveBuffer(url))]);
}

export function clearRiveCache(): void {
  bufferCache.clear();
}

export function waitForFirstRiveFrame(
  rive: { drawFrame: () => void },
  raf: typeof requestAnimationFrame = requestAnimationFrame,
): Promise<void> {
  rive.drawFrame();
  return new Promise((resolve) => {
    raf(() => {
      raf(() => {
        resolve();
      });
    });
  });
}
