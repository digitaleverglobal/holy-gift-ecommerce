export const loadJsBarcode = (): Promise<void> => {
  return new Promise((resolve, reject) => {
    if (typeof (window as any).JsBarcode !== "undefined") {
      resolve();
      return;
    }
    const script = document.createElement("script");
    script.src =
      "https://cdn.jsdelivr.net/npm/jsbarcode@3.11.5/dist/JsBarcode.all.min.js";
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Failed to load JsBarcode"));
    document.head.appendChild(script);
  });
};
