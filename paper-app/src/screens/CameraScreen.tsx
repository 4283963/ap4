import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  Alert,
  ActivityIndicator,
  SafeAreaView,
} from 'react-native';
import { Camera, CameraType } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import * as MediaLibrary from 'expo-media-library';
import { Master, recordApi, PaperRecord } from '../api';
import { ScoreIndicator } from '../components/ScoreIndicator';
import { formatDate } from '../utils/storage';

interface CameraScreenProps {
  master: Master;
  onChangeMaster: () => void;
}

export const CameraScreen: React.FC<CameraScreenProps> = ({
  master,
  onChangeMaster,
}) => {
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const [type, setType] = useState(CameraType.back);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<any>(null);
  const [todayStats, setTodayStats] = useState({ total: 0, qualified: 0 });

  const cameraRef = useRef<Camera>(null);

  useEffect(() => {
    (async () => {
      const { status: cameraStatus } = await Camera.requestCameraPermissionsAsync();
      const { status: mediaStatus } = await MediaLibrary.requestPermissionsAsync();
      setHasPermission(cameraStatus === 'granted' && mediaStatus === 'granted');
    })();
    loadTodayStats();
  }, [master]);

  const loadTodayStats = async () => {
    try {
      const today = new Date().toISOString().split('T')[0];
      const response = await recordApi.list({
        master_id: master.id,
        date_from: today,
        date_to: today,
      });
      const records = response.data;
      setTodayStats({
        total: records.length,
        qualified: records.filter((r) => r.is_qualified).length,
      });
    } catch (error) {
      console.error('Failed to load stats:', error);
    }
  };

  const takePicture = async () => {
    if (!cameraRef.current) return;

    try {
      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.8,
        base64: false,
        skipProcessing: false,
      });
      setCapturedImage(photo.uri);
      setAnalysisResult(null);
    } catch (error) {
      Alert.alert('错误', '拍照失败，请重试');
    }
  };

  const pickFromGallery = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        setCapturedImage(result.assets[0].uri);
        setAnalysisResult(null);
      }
    } catch (error) {
      Alert.alert('错误', '选择图片失败');
    }
  };

  const uploadAndAnalyze = async () => {
    if (!capturedImage) return;

    setAnalyzing(true);
    try {
      const response = await recordApi.upload(master.id, capturedImage);

      if (response.data.success) {
        setAnalysisResult(response.data.record);
        setTodayStats((prev) => ({
          total: prev.total + 1,
          qualified: prev.qualified + (response.data.record.is_qualified ? 1 : 0),
        }));
        await MediaLibrary.saveToLibraryAsync(capturedImage);
      }
    } catch (error: any) {
      Alert.alert('分析失败', error.response?.data?.detail || '请检查网络连接');
    } finally {
      setAnalyzing(false);
    }
  };

  const retake = () => {
    setCapturedImage(null);
    setAnalysisResult(null);
  };

  const continueCapture = () => {
    setCapturedImage(null);
    setAnalysisResult(null);
  };

  if (hasPermission === null) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color="#8b4513" />
      </View>
    );
  }

  if (hasPermission === false) {
    return (
      <View style={styles.container}>
        <Text style={styles.permissionText}>没有相机权限，请在设置中开启</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.masterName}>{master.name} 师傅</Text>
          <Text style={styles.masterId}>工号: {master.employee_id}</Text>
        </View>
        <TouchableOpacity style={styles.changeButton} onPress={onChangeMaster}>
          <Text style={styles.changeButtonText}>切换</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.statsBar}>
        <View style={styles.statItem}>
          <Text style={styles.statValue}>{todayStats.total}</Text>
          <Text style={styles.statLabel}>今日捞纸</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}>
          <Text style={[styles.statValue, { color: '#2ecc71' }]}>
            {todayStats.qualified}
          </Text>
          <Text style={styles.statLabel}>合格</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}>
          <Text style={styles.statValue}>
            {todayStats.total > 0
              ? ((todayStats.qualified / todayStats.total) * 100).toFixed(0) + '%'
              : '-'}
          </Text>
          <Text style={styles.statLabel}>合格率</Text>
        </View>
      </View>

      <View style={styles.cameraContainer}>
        {capturedImage ? (
          <View style={styles.previewContainer}>
            <Image source={{ uri: capturedImage }} style={styles.preview} />

            {analyzing && (
              <View style={styles.analyzingOverlay}>
                <ActivityIndicator size="large" color="#fff" />
                <Text style={styles.analyzingText}>正在分析纸张厚度...</Text>
              </View>
            )}

            {analysisResult && !analyzing && (
              <View style={styles.resultOverlay}>
                <View
                  style={[
                    styles.resultBanner,
                    {
                      backgroundColor: analysisResult.is_qualified
                        ? 'rgba(46, 204, 113, 0.95)'
                        : 'rgba(231, 76, 60, 0.95)',
                    },
                  ]}
                >
                  <Text style={styles.resultTitle}>
                    {analysisResult.is_qualified ? '✓ 合格' : '✗ 不合格'}
                  </Text>
                  <Text style={styles.resultTime}>
                    {formatDate(analysisResult.created_at)}
                  </Text>
                </View>

                <View style={styles.scoresContainer}>
                  <ScoreIndicator
                    score={analysisResult.overall_score}
                    label="综合评分"
                    size="large"
                  />
                </View>

                <View style={styles.subScores}>
                  <ScoreIndicator
                    score={analysisResult.thickness_uniformity}
                    label="厚度均匀度"
                  />
                  <ScoreIndicator
                    score={analysisResult.viscosity_score}
                    label="黏稠度"
                  />
                  <ScoreIndicator
                    score={analysisResult.water_flow_score}
                    label="水流状态"
                  />
                </View>

                <Text style={styles.analysisText}>
                  {analysisResult.analysis_result}
                </Text>
              </View>
            )}
          </View>
        ) : (
          <Camera
            ref={cameraRef}
            style={styles.camera}
            type={type}
            ratio="4:3"
            autoFocus={Camera.Constants.AutoFocus.on}
          >
            <View style={styles.cameraOverlay}>
              <View style={styles.scanFrame} />
              <Text style={styles.scanHint}>
                将捞纸槽对准框内，保持纸帘居中
              </Text>
            </View>
          </Camera>
        )}
      </View>

      <View style={styles.controls}>
        {capturedImage ? (
          analysisResult ? (
            <>
              <TouchableOpacity
                style={[styles.controlButton, styles.secondaryButton]}
                onPress={retake}
              >
                <Text style={styles.secondaryButtonText}>重拍</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.controlButton, styles.primaryButton]}
                onPress={continueCapture}
              >
                <Text style={styles.primaryButtonText}>继续捞纸</Text>
              </TouchableOpacity>
            </>
          ) : (
            <>
              <TouchableOpacity
                style={[styles.controlButton, styles.secondaryButton]}
                onPress={retake}
                disabled={analyzing}
              >
                <Text style={styles.secondaryButtonText}>重拍</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.controlButton,
                  styles.primaryButton,
                  analyzing && styles.buttonDisabled,
                ]}
                onPress={uploadAndAnalyze}
                disabled={analyzing}
              >
                <Text style={styles.primaryButtonText}>
                  {analyzing ? '分析中...' : '上传分析'}
                </Text>
              </TouchableOpacity>
            </>
          )
        ) : (
          <>
            <TouchableOpacity
              style={styles.galleryButton}
              onPress={pickFromGallery}
            >
              <Text style={styles.galleryButtonText}>相册</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.captureButton}
              onPress={takePicture}
            >
              <View style={styles.captureButtonInner} />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.flipButton}
              onPress={() =>
                setType(
                  type === CameraType.back ? CameraType.front : CameraType.back
                )
              }
            >
              <Text style={styles.flipButtonText}>翻转</Text>
            </TouchableOpacity>
          </>
        )}
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#1a1a1a',
  },
  masterName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
  },
  masterId: {
    fontSize: 12,
    color: '#999',
    marginTop: 2,
  },
  changeButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: '#8b4513',
    borderRadius: 6,
  },
  changeButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '500',
  },
  statsBar: {
    flexDirection: 'row',
    backgroundColor: '#2a2a2a',
    paddingVertical: 12,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
  },
  statLabel: {
    fontSize: 12,
    color: '#999',
    marginTop: 4,
  },
  statDivider: {
    width: 1,
    backgroundColor: '#444',
  },
  cameraContainer: {
    flex: 1,
    position: 'relative',
  },
  camera: {
    flex: 1,
    justifyContent: 'center',
  },
  cameraOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: '5%',
  },
  scanFrame: {
    width: '80%',
    height: '60%',
    borderWidth: 2,
    borderColor: 'rgba(139, 69, 19, 0.8)',
    borderRadius: 4,
    borderStyle: 'solid',
  },
  scanHint: {
    color: 'rgba(255, 255, 255, 0.9)',
    fontSize: 14,
    marginTop: 20,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 4,
  },
  previewContainer: {
    flex: 1,
    position: 'relative',
  },
  preview: {
    flex: 1,
    resizeMode: 'contain',
  },
  analyzingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  analyzingText: {
    color: '#fff',
    fontSize: 16,
    marginTop: 16,
  },
  resultOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.9)',
    padding: 20,
  },
  resultBanner: {
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 16,
  },
  resultTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
  },
  resultTime: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.8)',
    marginTop: 4,
  },
  scoresContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginBottom: 12,
  },
  subScores: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 8,
    paddingVertical: 12,
    marginBottom: 12,
  },
  analysisText: {
    color: '#fff',
    fontSize: 13,
    lineHeight: 20,
    textAlign: 'center',
  },
  controls: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    padding: 24,
    backgroundColor: '#1a1a1a',
  },
  controlButton: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginHorizontal: 8,
  },
  primaryButton: {
    backgroundColor: '#2ecc71',
  },
  secondaryButton: {
    backgroundColor: '#555',
  },
  primaryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  secondaryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  galleryButton: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#333',
    justifyContent: 'center',
    alignItems: 'center',
  },
  galleryButtonText: {
    color: '#fff',
    fontSize: 12,
  },
  captureButton: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
  },
  captureButtonInner: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#8b4513',
  },
  flipButton: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#333',
    justifyContent: 'center',
    alignItems: 'center',
  },
  flipButtonText: {
    color: '#fff',
    fontSize: 12,
  },
  permissionText: {
    color: '#666',
    fontSize: 16,
    textAlign: 'center',
    padding: 32,
  },
});
