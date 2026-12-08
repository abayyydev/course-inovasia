/**
 * Utility untuk memproses tanda tangan instruktur secara otomatis (Client-side Auto-trimming & Normalization).
 * 
 * Menjamin apapun input gambar dari instruktur (aspek rasio acak, padding kosong besar, atau scan kertas),
 * tanda tangan akan dipangkas ke batas goresan tinta murni (bounding box) dan dinormalisasi
 * sehingga selalu duduk presisi dan proporsional di atas garis nama sertifikat.
 */

const signatureCache = new Map<string, string>();

/**
 * Memangkas ruang kosong transparan (atau latar putih) di sekeliling goresan tanda tangan
 * dan mengembalikan data URL PNG bersih yang siap dirender secara presisi.
 */
export async function trimSignatureImage(
  rawUrl: string,
  padding: number = 4
): Promise<string> {
  if (!rawUrl || typeof window === "undefined") return rawUrl;

  // Cek cache memori agar tidak mengulang proses canvas
  if (signatureCache.has(rawUrl)) {
    return signatureCache.get(rawUrl)!;
  }

  return new Promise((resolve) => {
    // Jika URL eksternal (katib.cloud atau remote lain), lewatkan proxy untuk bypass CORS canvas taint
    let loadUrl = rawUrl;
    if (rawUrl.startsWith("http://") || rawUrl.startsWith("https://")) {
      try {
        const parsed = new URL(rawUrl);
        if (typeof window !== "undefined" && parsed.origin !== window.location.origin) {
          loadUrl = `/api/proxy-image?url=${encodeURIComponent(rawUrl)}`;
        }
      } catch {
        // Fallback gunakan rawUrl jika parsing gagal
      }
    }

    const img = new Image();
    img.crossOrigin = "anonymous";

    const cleanup = () => {
      img.onload = null;
      img.onerror = null;
    };

    img.onload = () => {
      try {
        const w = img.naturalWidth || img.width;
        const h = img.naturalHeight || img.height;
        if (!w || !h) {
          cleanup();
          resolve(rawUrl);
          return;
        }

        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        if (!ctx) {
          cleanup();
          resolve(rawUrl);
          return;
        }

        ctx.drawImage(img, 0, 0);
        const imgData = ctx.getImageData(0, 0, w, h);
        const data = imgData.data;

        // Cek apakah gambar memiliki transparansi atau solid background (misal scan kertas putih)
        let hasTransparency = false;
        for (let i = 3; i < data.length; i += 4) {
          if (data[i] < 240) {
            hasTransparency = true;
            break;
          }
        }

        // 1. Sampling 4 sisi tepi border untuk mendeteksi ambient noise floor & luminansi background
        let borderAlphaSum = 0;
        let borderLumSum = 0;
        let borderCount = 0;
        const borderAlphaSamples: number[] = [];

        const stepX = Math.max(1, Math.floor(w / 40));
        const stepY = Math.max(1, Math.floor(h / 40));
        const sampleBorder = (x: number, y: number) => {
          const idx = (y * w + x) * 4;
          const a = data[idx + 3];
          const lum = 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
          borderAlphaSum += a;
          borderLumSum += lum;
          borderAlphaSamples.push(a);
          borderCount++;
        };

        for (let x = 0; x < w; x += stepX) {
          sampleBorder(x, 0);
          sampleBorder(x, h - 1);
        }
        for (let y = 0; y < h; y += stepY) {
          sampleBorder(0, y);
          sampleBorder(w - 1, y);
        }

        borderAlphaSamples.sort((a, b) => a - b);
        const borderAlphaP90 = borderAlphaSamples.length > 0
          ? borderAlphaSamples[Math.floor(borderAlphaSamples.length * 0.9)]
          : 0;
        const avgBorderLum = borderCount > 0 ? borderLumSum / borderCount : 240;

        // Cutoff kebisingan transparan dinamis (minimal 70, atau p90 border + 10)
        const dynamicAlphaCutoff = Math.max(70, Math.min(115, borderAlphaP90 + 10));

        let minX = w;
        let minY = h;
        let maxX = 0;
        let maxY = 0;
        let hasStrokes = false;

        const alphaMap = new Uint8Array(w * h);

        if (hasTransparency) {
          // PNG Transparan: Bersihkan residu noise, bintik checkerboard, dan potong tepat pada batas tinta
          for (let y = 0; y < h; y++) {
            for (let x = 0; x < w; x++) {
              const idx = (y * w + x) * 4;
              let alpha = data[idx + 3];

              // Hapus noise di bawah batas kebisingan ambient
              if (alpha < dynamicAlphaCutoff) {
                data[idx + 3] = 0;
                alpha = 0;
              }
              alphaMap[y * w + x] = alpha;
            }
          }

          // Multi-Pass Morphological Despeckle (2 putaran) untuk membersihkan bintik pixel terisolasi / residu
          for (let pass = 0; pass < 2; pass++) {
            for (let y = 1; y < h - 1; y++) {
              for (let x = 1; x < w - 1; x++) {
                const idx = y * w + x;
                const currentA = alphaMap[idx];
                if (currentA > 0) {
                  let neighborCount = 0;
                  for (let dy = -1; dy <= 1; dy++) {
                    for (let dx = -1; dx <= 1; dx++) {
                      if (dx === 0 && dy === 0) continue;
                      if (alphaMap[(y + dy) * w + (x + dx)] > 40) {
                        neighborCount++;
                      }
                    }
                  }
                  if (neighborCount < 3) {
                    data[idx * 4 + 3] = 0;
                    alphaMap[idx] = 0;
                  }
                }
              }
            }
          }

          // Hitung bounding box hanya dari pixel tinta yang valid (alpha > 60)
          for (let y = 0; y < h; y++) {
            for (let x = 0; x < w; x++) {
              const idx = y * w + x;
              if (alphaMap[idx] > 60) {
                if (x < minX) minX = x;
                if (x > maxX) maxX = x;
                if (y < minY) minY = y;
                if (y > maxY) maxY = y;
                hasStrokes = true;
              }
            }
          }
          ctx.putImageData(imgData, 0, 0);
        } else {
          // JPEG / Scan Kertas Putih Solid: Deteksi goresan gelap (luminance adaptive)
          const highCutoff = Math.min(165, Math.max(125, avgBorderLum - 25));
          const lowCutoff = Math.max(25, highCutoff - 70);

          for (let y = 0; y < h; y++) {
            for (let x = 0; x < w; x++) {
              const idx = (y * w + x) * 4;
              const r = data[idx];
              const g = data[idx + 1];
              const b = data[idx + 2];
              const lum = 0.299 * r + 0.587 * g + 0.114 * b;

              if (lum >= highCutoff) {
                data[idx + 3] = 0;
                alphaMap[y * w + x] = 0;
              } else if (lum > lowCutoff) {
                const factor = (highCutoff - lum) / (highCutoff - lowCutoff);
                const calculatedAlpha = Math.round(255 * Math.pow(factor, 1.8));
                if (calculatedAlpha < dynamicAlphaCutoff) {
                  data[idx + 3] = 0;
                  alphaMap[y * w + x] = 0;
                } else {
                  data[idx + 3] = calculatedAlpha;
                  alphaMap[y * w + x] = calculatedAlpha;
                }
              } else {
                data[idx + 3] = 255;
                alphaMap[y * w + x] = 255;
              }
            }
          }

          // Multi-Pass Morphological Despeckle filter untuk scan kertas (2 putaran)
          for (let pass = 0; pass < 2; pass++) {
            for (let y = 1; y < h - 1; y++) {
              for (let x = 1; x < w - 1; x++) {
                const idx = y * w + x;
                const currentA = alphaMap[idx];
                if (currentA > 0) {
                  let neighborCount = 0;
                  for (let dy = -1; dy <= 1; dy++) {
                    for (let dx = -1; dx <= 1; dx++) {
                      if (dx === 0 && dy === 0) continue;
                      if (alphaMap[(y + dy) * w + (x + dx)] > 45) {
                        neighborCount++;
                      }
                    }
                  }
                  if (neighborCount < 3) {
                    data[idx * 4 + 3] = 0;
                    alphaMap[idx] = 0;
                  }
                }
              }
            }
          }

          // Hitung bounding box (alpha > 60)
          for (let y = 0; y < h; y++) {
            for (let x = 0; x < w; x++) {
              if (alphaMap[y * w + x] > 60) {
                if (x < minX) minX = x;
                if (x > maxX) maxX = x;
                if (y < minY) minY = y;
                if (y > maxY) maxY = y;
                hasStrokes = true;
              }
            }
          }

          ctx.putImageData(imgData, 0, 0);
        }

        if (!hasStrokes) {
          cleanup();
          signatureCache.set(rawUrl, rawUrl);
          resolve(rawUrl);
          return;
        }

        // Tambahkan padding proporsional di sekeliling goresan tinta
        const clampedMinX = Math.max(0, minX - padding);
        const clampedMinY = Math.max(0, minY - padding);
        const clampedMaxX = Math.min(w, maxX + padding);
        const clampedMaxY = Math.min(h, maxY + padding);

        const cropW = Math.max(1, clampedMaxX - clampedMinX);
        const cropH = Math.max(1, clampedMaxY - clampedMinY);

        const croppedCanvas = document.createElement("canvas");
        croppedCanvas.width = cropW;
        croppedCanvas.height = cropH;
        const croppedCtx = croppedCanvas.getContext("2d");
        if (!croppedCtx) {
          cleanup();
          resolve(rawUrl);
          return;
        }

        croppedCtx.drawImage(
          canvas,
          clampedMinX,
          clampedMinY,
          cropW,
          cropH,
          0,
          0,
          cropW,
          cropH
        );

        const dataUrl = croppedCanvas.toDataURL("image/png");
        signatureCache.set(rawUrl, dataUrl);
        cleanup();
        resolve(dataUrl);
      } catch (err) {
        console.warn("[trimSignatureImage] Gagal memangkas gambar, menggunakan raw URL:", err);
        cleanup();
        resolve(rawUrl);
      }
    };

    img.onerror = () => {
      cleanup();
      resolve(rawUrl);
    };

    img.src = loadUrl;
  });
}
