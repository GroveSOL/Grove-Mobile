/**
 * ProofCamera — full-screen camera for check-in proof capture.
 *
 * Features:
 * - Photo: single tap on capture button
 * - Video: long-press up to 30s with red indicator + progress bar
 * - Front / rear camera toggle
 * - Flash toggle (photo mode only)
 * - Proof requirements banner at top
 * - Graceful permissions-denial state
 */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View, Text, Pressable, ActivityIndicator } from 'react-native';

import {
  CameraView,
  type CameraType,
  type FlashMode,
  useCameraPermissions,
  useMicrophonePermissions,
} from 'expo-camera';
import { MAX_PROOF_VIDEO_SECONDS } from '../../constants/commitment';

export interface ProofCameraProps {
  /** Proof requirements shown as the top banner */
  proofRequirements: string;
  /**
   * Called when the user captures a photo or finishes recording a video.
   * @param uri  Local file URI
   * @param type 'photo' or 'video'
   */
  onCapture: (uri: string, type: 'photo' | 'video') => void;
}

/**
 * Full-screen Expo Camera with GROVE overlay for proof capture.
 * Single-tap for photo, long-press for video (max 30 s).
 */
export function ProofCamera({ proofRequirements, onCapture }: ProofCameraProps): React.JSX.Element {
  const [camPermission, requestCamPermission] = useCameraPermissions();
  const [micPermission, requestMicPermission] = useMicrophonePermissions();

  const [facing, setFacing] = useState<CameraType>('back');
  const [flash, setFlash] = useState<FlashMode>('off');
  const [isRecording, setIsRecording] = useState(false);
  const [videoProgress, setVideoProgress] = useState(0); // 0–100
  const cameraRef = useRef<CameraView>(null);
  const pressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const progressInterval = useRef<ReturnType<typeof setInterval> | null>(null);
  const recordingStarted = useRef(false);

  const clearTimers = useCallback(() => {
    if (pressTimer.current) {
      clearTimeout(pressTimer.current);
      pressTimer.current = null;
    }
    if (progressInterval.current) {
      clearInterval(progressInterval.current);
      progressInterval.current = null;
    }
  }, []);

  useEffect(() => () => clearTimers(), [clearTimers]);

  // ─── Permissions ──────────────────────────────────────────────────────────

  const granted = camPermission?.granted && micPermission?.granted;

  const handleRequestPermissions = useCallback(async () => {
    if (!camPermission?.granted) await requestCamPermission();
    if (!micPermission?.granted) await requestMicPermission();
  }, [camPermission, micPermission, requestCamPermission, requestMicPermission]);

  if (!camPermission || !micPermission) {
    return (
      <View className="flex-1 bg-black items-center justify-center">
        <ActivityIndicator color="#fff" />
      </View>
    );
  }

  if (!granted) {
    return (
      <View className="flex-1 bg-black items-center justify-center px-8 gap-4">
        <Text className="text-white text-5xl">📷</Text>
        <Text className="text-white text-lg font-semibold text-center">
          Camera & Microphone Access Required
        </Text>
        <Text className="text-gray-400 text-sm text-center">
          GROVE needs camera access for proof photos and microphone access for video check-ins.
        </Text>
        <Pressable
          className="bg-grove-primary rounded-grove px-6 py-3 mt-2"
          onPress={() => void handleRequestPermissions()}
          accessibilityRole="button"
        >
          <Text className="text-white font-semibold">Grant Permissions</Text>
        </Pressable>
      </View>
    );
  }

  // ─── Capture handlers ─────────────────────────────────────────────────────

  const handleTakePhoto = async () => {
    if (!cameraRef.current || isRecording) return;
    try {
      const photo = await cameraRef.current.takePictureAsync({ quality: 0.85 });
      if (photo?.uri) onCapture(photo.uri, 'photo');
    } catch {
      // ignore
    }
  };

  const stopVideoRecording = () => {
    if (!cameraRef.current || !recordingStarted.current) return;
    cameraRef.current.stopRecording();
  };

  const startVideoRecording = async () => {
    if (!cameraRef.current || isRecording) return;
    recordingStarted.current = true;
    setIsRecording(true);
    setVideoProgress(0);

    const startTime = Date.now();
    progressInterval.current = setInterval(() => {
      const elapsed = (Date.now() - startTime) / 1000;
      const pct = Math.min((elapsed / MAX_PROOF_VIDEO_SECONDS) * 100, 100);
      setVideoProgress(pct);
      if (pct >= 100) stopVideoRecording();
    }, 200);

    try {
      const video = await cameraRef.current.recordAsync({
        maxDuration: MAX_PROOF_VIDEO_SECONDS,
      });
      if (video?.uri) onCapture(video.uri, 'video');
    } catch {
      // ignore
    } finally {
      clearTimers();
      setIsRecording(false);
      setVideoProgress(0);
      recordingStarted.current = false;
    }
  };

  // Long-press starts video after 300 ms; short tap takes photo
  const handlePressIn = () => {
    pressTimer.current = setTimeout(() => {
      void startVideoRecording();
    }, 300);
  };

  const handlePressOut = () => {
    if (isRecording) {
      stopVideoRecording();
      return;
    }
    if (pressTimer.current) {
      clearTimeout(pressTimer.current);
      pressTimer.current = null;
      void handleTakePhoto();
    }
  };

  const remainingSecs = Math.max(
    0,
    MAX_PROOF_VIDEO_SECONDS - Math.round((videoProgress / 100) * MAX_PROOF_VIDEO_SECONDS),
  );

  return (
    <View className="flex-1 bg-black">
      <CameraView
        ref={cameraRef}
        className="flex-1"
        facing={facing}
        flash={flash}
        mode={isRecording ? 'video' : 'picture'}
      >
        {/* ── Top overlay: proof requirements ──────────────────────────── */}
        <View className="absolute top-0 left-0 right-0 bg-black/60 px-4 pt-4 pb-3 gap-1">
          <Text className="text-white text-xs font-semibold uppercase tracking-wider opacity-70">
            Proof Requirements
          </Text>
          <Text className="text-white text-sm leading-tight" numberOfLines={2}>
            {proofRequirements}
          </Text>
        </View>

        {/* ── Controls: flash + flip ────────────────────────────────────── */}
        <View className="absolute top-20 right-4 gap-3">
          {!isRecording && (
            <Pressable
              className="bg-black/50 rounded-full w-11 h-11 items-center justify-center"
              onPress={() => setFlash((f) => (f === 'off' ? 'on' : 'off'))}
              accessibilityRole="button"
              accessibilityLabel={`Flash ${flash === 'off' ? 'off' : 'on'}`}
            >
              <Text className="text-xl">{flash === 'off' ? '⚡' : '🔦'}</Text>
            </Pressable>
          )}
          <Pressable
            className="bg-black/50 rounded-full w-11 h-11 items-center justify-center"
            onPress={() => setFacing((f) => (f === 'back' ? 'front' : 'back'))}
            accessibilityRole="button"
            accessibilityLabel="Flip camera"
          >
            <Text className="text-xl">🔄</Text>
          </Pressable>
        </View>

        {/* ── Video progress bar ────────────────────────────────────────── */}
        {isRecording && (
          <View className="absolute top-0 left-0 right-0 h-1 bg-transparent">
            <View className="h-full bg-red-500" style={{ width: `${videoProgress}%` }} />
          </View>
        )}

        {/* ── Recording dot + countdown ─────────────────────────────────── */}
        {isRecording && (
          <View className="absolute top-3 left-0 right-0 items-center">
            <View className="flex-row items-center gap-1.5 bg-black/70 rounded-full px-3 py-1">
              <View className="w-2 h-2 rounded-full bg-red-500" />
              <Text className="text-white text-xs font-semibold">{remainingSecs}s</Text>
            </View>
          </View>
        )}

        {/* ── Capture button ────────────────────────────────────────────── */}
        <View className="absolute bottom-8 left-0 right-0 items-center">
          <Text className="text-white text-xs mb-3 opacity-70">
            {isRecording ? 'Release to stop' : 'Tap photo · Hold video'}
          </Text>
          <Pressable
            onPressIn={handlePressIn}
            onPressOut={handlePressOut}
            accessibilityRole="button"
            accessibilityLabel={isRecording ? 'Stop recording' : 'Capture proof'}
          >
            <View
              className="rounded-full border-4 w-20 h-20 items-center justify-center"
              style={{ borderColor: isRecording ? '#ef4444' : '#ffffff' }}
            >
              {isRecording ? (
                <View className="w-8 h-8 rounded-sm bg-red-500" />
              ) : (
                <View className="w-14 h-14 rounded-full bg-white" />
              )}
            </View>
          </Pressable>
        </View>
      </CameraView>
    </View>
  );
}
