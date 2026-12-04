export function getDeviceId(): string {
  if (typeof window === "undefined") return "unknown";
  return btoa(navigator.userAgent + screen.width + screen.height).slice(0, 32);
}

export function withTimeout<T>(promise: PromiseLike<T>, ms = 10000): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("REQUEST_TIMEOUT")), ms);
    promise.then(
      (value) => { clearTimeout(timer); resolve(value); },
      (err) => { clearTimeout(timer); reject(err); },
    );
  });
}
