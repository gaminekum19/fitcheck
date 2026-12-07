"""Shared MediaPipe models. They are not thread-safe, so each is guarded by a lock."""
import threading
from functools import lru_cache

import mediapipe as mp

_pose_lock = threading.Lock()
_face_lock = threading.Lock()


@lru_cache
def _pose():
    # model_complexity=1 ships inside the mediapipe wheel (no download at runtime).
    return mp.solutions.pose.Pose(static_image_mode=True, model_complexity=1, enable_segmentation=True, min_detection_confidence=0.5)


@lru_cache
def _face():
    # model_selection=1: full-range model, works for faces further from the camera.
    return mp.solutions.face_detection.FaceDetection(model_selection=1, min_detection_confidence=0.6)


def run_pose(rgb):
    with _pose_lock:
        return _pose().process(rgb)


def run_face(rgb):
    with _face_lock:
        return _face().process(rgb)
