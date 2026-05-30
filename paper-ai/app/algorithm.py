import cv2
import numpy as np
from typing import Dict, Tuple
from .config import (
    THICKNESS_THRESHOLD,
    CROP_CENTER_X_RATIO,
    CROP_CENTER_Y_RATIO,
    CROP_WIDTH_RATIO,
    CROP_HEIGHT_RATIO,
    ANALYSIS_TARGET_WIDTH,
)


class PaperAnalyzer:
    def __init__(self):
        self.thickness_threshold = THICKNESS_THRESHOLD
        self.crop_cx = CROP_CENTER_X_RATIO
        self.crop_cy = CROP_CENTER_Y_RATIO
        self.crop_w = CROP_WIDTH_RATIO
        self.crop_h = CROP_HEIGHT_RATIO
        self.target_width = ANALYSIS_TARGET_WIDTH

    def _extract_roi(self, img: np.ndarray) -> Tuple[np.ndarray, Dict]:
        h, w = img.shape[:2]

        crop_w_px = int(w * self.crop_w)
        crop_h_px = int(h * self.crop_h)

        cx = int(w * self.crop_cx)
        cy = int(h * self.crop_cy)

        x1 = cx - crop_w_px // 2
        y1 = cy - crop_h_px // 2
        x2 = x1 + crop_w_px
        y2 = y1 + crop_h_px

        x1 = max(0, x1)
        y1 = max(0, y1)
        x2 = min(w, x2)
        y2 = min(h, y2)

        actual_crop_w = x2 - x1
        actual_crop_h = y2 - y1

        roi = img[y1:y2, x1:x2]

        if self.target_width > 0 and actual_crop_w > self.target_width:
            scale = self.target_width / actual_crop_w
            roi = cv2.resize(
                roi,
                (self.target_width, int(actual_crop_h * scale)),
                interpolation=cv2.INTER_AREA,
            )

        roi_info = {
            "original_size": [w, h],
            "crop_center": [cx, cy],
            "crop_rect": [x1, y1, x2, y2],
            "crop_size": [actual_crop_w, actual_crop_h],
            "roi_size": list(roi.shape[:2][::-1]),
        }

        return roi, roi_info

    def analyze(self, image_path: str) -> Dict:
        img = cv2.imread(image_path)
        if img is None:
            return {
                "success": False,
                "error": "无法读取图片",
            }

        roi, roi_info = self._extract_roi(img)
        gray = cv2.cvtColor(roi, cv2.COLOR_BGR2GRAY)

        thickness_uniformity, thickness_details = self._analyze_thickness_uniformity(gray)
        viscosity_score, viscosity_details = self._analyze_viscosity(roi, gray)
        water_flow_score, flow_details = self._analyze_water_flow(gray)

        overall_score = (
            thickness_uniformity * 0.4
            + viscosity_score * 0.3
            + water_flow_score * 0.3
        )

        is_qualified = overall_score >= (1 - self.thickness_threshold)

        analysis_result = self._generate_analysis(
            thickness_uniformity, viscosity_score, water_flow_score, overall_score
        )

        return {
            "success": True,
            "thickness_uniformity": round(float(thickness_uniformity), 4),
            "viscosity_score": round(float(viscosity_score), 4),
            "water_flow_score": round(float(water_flow_score), 4),
            "overall_score": round(float(overall_score), 4),
            "is_qualified": bool(is_qualified),
            "analysis_result": analysis_result,
            "details": {
                "roi": roi_info,
                "thickness": thickness_details,
                "viscosity": viscosity_details,
                "water_flow": flow_details,
            },
        }

    def _analyze_thickness_uniformity(self, gray: np.ndarray) -> Tuple[float, Dict]:
        h, w = gray.shape
        num_blocks_h = 5
        num_blocks_w = 5

        block_h = h // num_blocks_h
        block_w = w // num_blocks_w

        block_means = []
        for i in range(num_blocks_h):
            for j in range(num_blocks_w):
                y1 = i * block_h
                y2 = (i + 1) * block_h if i < num_blocks_h - 1 else h
                x1 = j * block_w
                x2 = (j + 1) * block_w if j < num_blocks_w - 1 else w
                block = gray[y1:y2, x1:x2]
                block_means.append(float(np.mean(block)))

        block_means = np.array(block_means)
        mean_val = np.mean(block_means)
        std_val = np.std(block_means)

        if mean_val == 0:
            uniformity = 0.0
        else:
            cv_val = std_val / mean_val
            uniformity = max(0, 1 - cv_val * 3)

        details = {
            "grid": [num_blocks_h, num_blocks_w],
            "block_means": [round(float(m), 2) for m in block_means],
            "mean": round(float(mean_val), 2),
            "std": round(float(std_val), 2),
            "cv": round(float(std_val / mean_val) if mean_val > 0 else 0, 4),
        }

        return max(0, min(1, uniformity)), details

    def _analyze_viscosity(self, img: np.ndarray, gray: np.ndarray) -> Tuple[float, Dict]:
        hsv = cv2.cvtColor(img, cv2.COLOR_BGR2HSV)

        lower_pulp = np.array([80, 20, 20])
        upper_pulp = np.array([140, 255, 255])

        mask = cv2.inRange(hsv, lower_pulp, upper_pulp)
        total_px = mask.shape[0] * mask.shape[1]
        pulp_ratio = float(np.sum(mask > 0)) / total_px if total_px > 0 else 0

        edges = cv2.Canny(gray, 50, 150)
        edge_density = float(np.sum(edges > 0)) / total_px if total_px > 0 else 0

        laplacian = cv2.Laplacian(gray, cv2.CV_64F)
        texture_variance = float(np.var(laplacian))

        viscosity_from_ratio = min(1, pulp_ratio * 2)
        viscosity_from_texture = min(1, texture_variance / 1000)

        viscosity_score = viscosity_from_ratio * 0.6 + viscosity_from_texture * 0.4

        optimal_min, optimal_max = 0.3, 0.7
        if viscosity_score < optimal_min:
            adjusted = viscosity_score / optimal_min * 0.8
        elif viscosity_score > optimal_max:
            adjusted = (1 - viscosity_score) / (1 - optimal_max) * 0.8 + 0.2
        else:
            adjusted = 0.8 + 0.2 * (viscosity_score - optimal_min) / (
                optimal_max - optimal_min
            )

        details = {
            "pulp_ratio": round(pulp_ratio, 4),
            "edge_density": round(edge_density, 4),
            "texture_variance": round(texture_variance, 2),
            "raw_viscosity": round(viscosity_score, 4),
        }

        return max(0, min(1, adjusted)), details

    def _analyze_water_flow(self, gray: np.ndarray) -> Tuple[float, Dict]:
        sobelx = cv2.Sobel(gray, cv2.CV_64F, 1, 0, ksize=3)
        sobely = cv2.Sobel(gray, cv2.CV_64F, 0, 1, ksize=3)

        magnitude = np.sqrt(sobelx**2 + sobely**2)
        direction = np.arctan2(sobely, sobelx)

        mag_mean = float(np.mean(magnitude))
        mag_std = float(np.std(magnitude))

        direction_hist, _ = np.histogram(direction, bins=36, range=(-np.pi, np.pi))
        dir_hist_mean = float(np.mean(direction_hist))
        direction_uniformity = (
            1 - float(np.std(direction_hist)) / dir_hist_mean
            if dir_hist_mean > 0
            else 0
        )

        flow_score = 0.0
        if mag_mean > 0:
            flow_magnitude_score = min(1, mag_mean / 50)
            flow_consistency = (
                max(0, 1 - mag_std / (mag_mean * 2)) if mag_mean > 0 else 0
            )
            direction_score = max(0, direction_uniformity)

            flow_score = (
                flow_magnitude_score * 0.4
                + flow_consistency * 0.3
                + direction_score * 0.3
            )

        details = {
            "gradient_mean": round(mag_mean, 2),
            "gradient_std": round(mag_std, 2),
            "direction_uniformity": round(direction_uniformity, 4),
            "flow_magnitude_score": (
                round(min(1, mag_mean / 50), 4) if mag_mean > 0 else 0
            ),
        }

        return max(0, min(1, flow_score)), details

    def _generate_analysis(
        self,
        thickness: float,
        viscosity: float,
        water_flow: float,
        overall: float,
    ) -> str:
        results = []

        if thickness >= 0.85:
            results.append("厚度均匀度优秀")
        elif thickness >= 0.7:
            results.append("厚度均匀度良好")
        elif thickness >= 0.5:
            results.append("厚度均匀度一般")
        else:
            results.append("厚度均匀度较差，需注意捞纸力度和速度的一致性")

        if viscosity >= 0.8:
            results.append("纸浆黏稠度适宜")
        elif viscosity >= 0.6:
            results.append("纸浆黏稠度尚可")
        else:
            results.append("纸浆黏稠度需调整")

        if water_flow >= 0.8:
            results.append("水流状态良好")
        elif water_flow >= 0.6:
            results.append("水流状态一般")
        else:
            results.append("水流状态需注意，可能影响纸张成型")

        if overall >= 0.85:
            results.append("整体质量优秀，继续保持")
        elif overall >= 0.7:
            results.append("整体质量良好")
        elif overall >= 0.55:
            results.append("整体合格，仍有提升空间")
        else:
            results.append("本次不合格，建议调整捞纸手法")

        return "；".join(results)


analyzer = PaperAnalyzer()
