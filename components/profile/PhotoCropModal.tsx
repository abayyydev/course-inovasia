"use client";

import React, { useState, useCallback } from "react";
import Cropper, { Area } from "react-easy-crop";

interface PhotoCropModalProps {
  isOpen: boolean;
  imageSrc: string | null;
  fileName?: string;
  onClose: () => void;
  onSaveCrop: (croppedFile: File, previewUrl: string) => Promise<void>;
  isUploading?: boolean;
}

const createImage = (url: string): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const image = new Image();
    image.addEventListener("load", () => resolve(image));
    image.addEventListener("error", (error) => reject(error));
    image.setAttribute("crossOrigin", "anonymous");
    image.src = url;
  });

function getRadianAngle(degreeValue: number) {
  return (degreeValue * Math.PI) / 180;
}

function calculateRotatedBox(width: number, height: number, rotation: number) {
  const rotRad = getRadianAngle(rotation);
  return {
    width:
      Math.abs(Math.cos(rotRad) * width) + Math.abs(Math.sin(rotRad) * height),
    height:
      Math.abs(Math.sin(rotRad) * width) + Math.abs(Math.cos(rotRad) * height),
  };
}

async function getCroppedImg(
  imageSrc: string,
  pixelCrop: Area,
  rotation = 0,
  flipHorizontal = false
): Promise<Blob> {
  const image = await createImage(imageSrc);
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");

  if (!ctx) {
    throw new Error("Canvas 2D context tidak didukung");
  }

  const rotRad = getRadianAngle(rotation);
  const { width: bBoxWidth, height: bBoxHeight } = calculateRotatedBox(
    image.width,
    image.height,
    rotation
  );

  canvas.width = bBoxWidth;
  canvas.height = bBoxHeight;

  ctx.translate(bBoxWidth / 2, bBoxHeight / 2);
  ctx.rotate(rotRad);
  ctx.scale(flipHorizontal ? -1 : 1, 1);
  ctx.translate(-image.width / 2, -image.height / 2);

  ctx.drawImage(image, 0, 0);

  const croppedCanvas = document.createElement("canvas");
  const croppedCtx = croppedCanvas.getContext("2d");

  if (!croppedCtx) {
    throw new Error("Gagal menginisialisasi canvas pemotong gambar");
  }

  const exportSize = 512;
  croppedCanvas.width = exportSize;
  croppedCanvas.height = exportSize;

  croppedCtx.imageSmoothingEnabled = true;
  croppedCtx.imageSmoothingQuality = "high";

  croppedCtx.drawImage(
    canvas,
    pixelCrop.x,
    pixelCrop.y,
    pixelCrop.width,
    pixelCrop.height,
    0,
    0,
    exportSize,
    exportSize
  );

  return new Promise((resolve, reject) => {
    croppedCanvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error("Gagal mengonversi gambar hasil crop"));
      },
      "image/jpeg",
      0.95
    );
  });
}

export default function PhotoCropModal({
  isOpen,
  imageSrc,
  fileName = "profile_photo.jpg",
  onClose,
  onSaveCrop,
  isUploading = false,
}: PhotoCropModalProps) {
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [flipHorizontal, setFlipHorizontal] = useState(false);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(null);
  const [cropShape, setCropShape] = useState<"round" | "rect">("round");
  const [showGrid, setShowGrid] = useState(true);
  const [isProcessing, setIsProcessing] = useState(false);

  const onCropComplete = useCallback(
    (_croppedArea: Area, currentCroppedAreaPixels: Area) => {
      setCroppedAreaPixels(currentCroppedAreaPixels);
    },
    []
  );

  const handleReset = () => {
    setCrop({ x: 0, y: 0 });
    setZoom(1);
    setRotation(0);
    setFlipHorizontal(false);
  };

  const handleRotate90 = () => {
    setRotation((prev) => (prev + 90) % 360);
  };

  const handleToggleFlip = () => {
    setFlipHorizontal((prev) => !prev);
  };

  const handleSave = async () => {
    if (!imageSrc || !croppedAreaPixels) return;

    try {
      setIsProcessing(true);
      const croppedBlob = await getCroppedImg(
        imageSrc,
        croppedAreaPixels,
        rotation,
        flipHorizontal
      );

      const cleanFileName = fileName.replace(/\.[^/.]+$/, "") + "_cropped.jpg";
      const croppedFile = new File([croppedBlob], cleanFileName, {
        type: "image/jpeg",
      });

      const previewUrl = URL.createObjectURL(croppedBlob);
      await onSaveCrop(croppedFile, previewUrl);
    } catch (error) {
      console.error("Gagal melakukan crop foto:", error);
    } finally {
      setIsProcessing(false);
    }
  };

  if (!isOpen || !imageSrc) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-100 flex items-center justify-center p-4 sm:p-6 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-200"
      onClick={!isProcessing && !isUploading ? onClose : undefined}
    >
      <div
        className="relative w-full max-w-2xl bg-white dark:bg-[#151515] border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl flex flex-col overflow-hidden animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Modal */}
        <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-3 bg-white/90 dark:bg-[#151515]/90 backdrop-blur-md">
          <div className="flex items-center gap-2.5">
            <span className="p-2 rounded-xl bg-[#00BCD4]/10 text-[#00BCD4] flex items-center justify-center">
              <span className="material-symbols-outlined text-[20px]">crop</span>
            </span>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white leading-tight">
                Sesuaikan & Crop Foto Profil
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Geser, perbesar, atau putar foto agar pas di dalam lingkaran avatar
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isProcessing || isUploading}
            className="p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors cursor-pointer disabled:opacity-50"
            title="Batal dan tutup"
          >
            <span className="material-symbols-outlined text-[22px]">close</span>
          </button>
        </div>

        {/* Viewport Cropper Area */}
        <div className="relative w-full h-72 sm:h-96 bg-slate-950 overflow-hidden select-none">
          <Cropper
            image={imageSrc}
            crop={crop}
            zoom={zoom}
            rotation={rotation}
            aspect={1}
            cropShape={cropShape}
            showGrid={showGrid}
            transform={[
              `translate(${crop.x}px, ${crop.y}px)`,
              `rotate(${rotation}deg)`,
              `scale(${flipHorizontal ? -zoom : zoom}, ${zoom})`,
            ].join(" ")}
            onCropChange={setCrop}
            onCropComplete={onCropComplete}
            onZoomChange={setZoom}
            onRotationChange={setRotation}
          />

          {/* Quick Shape & Grid Toggle Overlay */}
          <div className="absolute top-3 right-3 flex items-center gap-1.5 z-20 bg-slate-900/70 backdrop-blur-md p-1.5 rounded-xl border border-white/10 shadow-lg">
            <button
              type="button"
              onClick={() => setCropShape(cropShape === "round" ? "rect" : "round")}
              className={`p-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer ${
                cropShape === "round"
                  ? "bg-[#00BCD4] text-white shadow-xs"
                  : "text-slate-300 hover:bg-white/10"
              }`}
              title="Ganti bentuk bingkai (Lingkaran / Persegi)"
            >
              <span className="material-symbols-outlined text-[16px]">
                {cropShape === "round" ? "radio_button_checked" : "crop_square"}
              </span>
              <span className="text-[11px] hidden sm:inline">
                {cropShape === "round" ? "Bulat" : "Kotak"}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setShowGrid(!showGrid)}
              className={`p-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer ${
                showGrid
                  ? "bg-slate-700 text-cyan-300"
                  : "text-slate-400 hover:bg-white/10"
              }`}
              title="Tampilkan / sembunyikan kisi grid bantuan"
            >
              <span className="material-symbols-outlined text-[16px]">grid_on</span>
            </button>
          </div>
        </div>

        {/* Advanced Toolbar Controls */}
        <div className="p-4 sm:p-5 bg-slate-50/70 dark:bg-[#181818]/70 border-t border-slate-100 dark:border-slate-800/80 space-y-4">
          {/* Zoom Slider */}
          <div className="flex items-center gap-3">
            <span className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5 w-20 shrink-0">
              <span className="material-symbols-outlined text-[16px] text-[#00BCD4]">zoom_in</span>
              <span>Zoom</span>
            </span>
            <button
              type="button"
              onClick={() => setZoom((prev) => Math.max(prev - 0.2, 1))}
              disabled={zoom <= 1}
              className="p-1 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-500 disabled:opacity-40 transition-colors cursor-pointer"
              title="Perkecil"
            >
              <span className="material-symbols-outlined text-[18px]">remove</span>
            </button>
            <input
              type="range"
              value={zoom}
              min={1}
              max={3}
              step={0.05}
              aria-label="Zoom"
              onChange={(e) => setZoom(Number(e.target.value))}
              className="w-full h-1.5 bg-slate-200 dark:bg-slate-700 rounded-lg appearance-none cursor-pointer accent-[#00BCD4]"
            />
            <button
              type="button"
              onClick={() => setZoom((prev) => Math.min(prev + 0.2, 3))}
              disabled={zoom >= 3}
              className="p-1 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-500 disabled:opacity-40 transition-colors cursor-pointer"
              title="Perbesar"
            >
              <span className="material-symbols-outlined text-[18px]">add</span>
            </button>
            <span className="text-xs font-mono font-semibold text-slate-500 dark:text-slate-400 w-10 text-right">
              {zoom.toFixed(1)}x
            </span>
          </div>

          {/* Rotation & Flip Controls */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-200/60 dark:border-slate-800/60">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleRotate90}
                className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-[#00BCD4]/50 hover:text-[#00BCD4] text-xs font-bold transition-all flex items-center gap-1.5 shadow-2xs active:scale-95 cursor-pointer"
                title="Putar 90 derajat searah jarum jam"
              >
                <span className="material-symbols-outlined text-[16px]">rotate_90_degrees_cw</span>
                <span>Putar 90&deg;</span>
              </button>

              <button
                type="button"
                onClick={handleToggleFlip}
                className={`px-3 py-1.5 rounded-xl border text-xs font-bold transition-all flex items-center gap-1.5 shadow-2xs active:scale-95 cursor-pointer ${
                  flipHorizontal
                    ? "bg-[#00BCD4]/10 border-[#00BCD4] text-[#00BCD4]"
                    : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-[#00BCD4]/50"
                }`}
                title="Cermin horizontal"
              >
                <span className="material-symbols-outlined text-[16px]">flip</span>
                <span>Cermin</span>
              </button>
            </div>

            <button
              type="button"
              onClick={handleReset}
              className="px-3 py-1.5 rounded-xl text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-bold transition-colors flex items-center gap-1 cursor-pointer"
              title="Kembalikan zoom, putaran, dan posisi ke default"
            >
              <span className="material-symbols-outlined text-[16px]">restart_alt</span>
              <span>Reset</span>
            </button>
          </div>
        </div>

        {/* Modal Sticky Footer */}
        <div className="p-4 sm:p-5 border-t border-slate-100 dark:border-slate-800/80 bg-white dark:bg-[#151515] flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={isProcessing || isUploading}
            className="px-5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold text-sm transition-all active:scale-95 cursor-pointer disabled:opacity-50"
          >
            Batal
          </button>

          <button
            type="button"
            onClick={handleSave}
            disabled={isProcessing || isUploading}
            className="bg-gradient-to-r from-[#00BCD4] to-cyan-500 hover:from-cyan-500 hover:to-cyan-600 disabled:from-cyan-400 disabled:to-cyan-400 text-white py-2.5 px-6 rounded-xl font-bold text-sm flex items-center justify-center gap-2 shadow-md shadow-cyan-500/20 active:scale-95 transition-all cursor-pointer disabled:cursor-wait"
          >
            {isProcessing || isUploading ? (
              <>
                <span className="size-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                <span>Memproses Foto...</span>
              </>
            ) : (
              <>
                <span className="material-symbols-outlined text-[18px]">check</span>
                <span>Terapkan & Unggah Foto</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
