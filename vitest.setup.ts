import "@testing-library/jest-dom/vitest";

// jsdom's Blob lacks .text(); polyfill using FileReader which jsdom does support
if (typeof Blob !== "undefined" && !Blob.prototype.text) {
  Object.defineProperty(Blob.prototype, "text", {
    value: function (this: Blob): Promise<string> {
      return new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.addEventListener("load", () => resolve(reader.result as string));
        reader.addEventListener("error", () => reject(reader.error));
        reader.readAsText(this);
      });
    },
    writable: true,
    configurable: true,
  });
}
