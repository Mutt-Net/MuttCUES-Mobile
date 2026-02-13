import React, { useState } from 'react';
import { View, Text, TouchableOpacity, Image, ActivityIndicator, Alert, ScrollView } from 'react-native';
import { launchImageLibrary } from 'react-native-image-picker';
import RNFS from 'react-native-fs';

const API_BASE = 'http://YOUR_SERVER_IP:8080';

const HomeScreen = ({ navigation }) => {
  const [selectedImage, setSelectedImage] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [jobId, setJobId] = useState(null);
  const [result, setResult] = useState(null);

  const pickImage = async () => {
    const result = await launchImageLibrary({
      mediaType: 'photo',
      quality: 1,
    });

    if (result.assets && result.assets[0]) {
      setSelectedImage(result.assets[0]);
      setResult(null);
    }
  };

  const submitForProcessing = async () => {
    if (!selectedImage) return;

    setUploading(true);
    setProcessing(true);

    try {
      const formData = new FormData();
      formData.append('file', {
        uri: selectedImage.uri,
        type: selectedImage.type,
        name: selectedImage.fileName,
      });
      formData.append('scaleFactor', '2');
      formData.append('modelName', 'ultramix_balanced');

      const response = await fetch(`${API_BASE}/api/jobs/process`, {
        method: 'POST',
        body: formData,
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      const data = await response.json();
      setJobId(data.jobId);
      
      pollJobStatus(data.jobId);
    } catch (error) {
      Alert.alert('Error', error.message);
      setProcessing(false);
    } finally {
      setUploading(false);
    }
  };

  const pollJobStatus = async (id) => {
    const checkStatus = async () => {
      try {
        const response = await fetch(`${API_BASE}/api/jobs/${id}`);
        const data = await response.json();

        if (data.status === 'COMPLETED') {
          setResult(data);
          setProcessing(false);
        } else if (data.status === 'FAILED') {
          Alert.alert('Error', data.errorMessage || 'Processing failed');
          setProcessing(false);
        } else {
          setTimeout(checkStatus, 2000);
        }
      } catch (error) {
        setTimeout(checkStatus, 2000);
      }
    };
    checkStatus();
  };

  const downloadResult = async () => {
    if (!result?.outputFileId) return;

    try {
      const response = await fetch(`${API_BASE}/api/upload/${result.outputFileId}`);
      const blob = await response.blob();
      
      const path = `${RNFS.DocumentDirectoryPath}/upscaled_${selectedImage.fileName}`;
      await RNFS.writeFile(path, blob, 'base64');
      
      Alert.alert('Success', `Saved to ${path}`);
    } catch (error) {
      Alert.alert('Error', 'Failed to download');
    }
  };

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>MuttCUES</Text>
      <Text style={styles.subtitle}>AI Image Upscaling</Text>

      <TouchableOpacity style={styles.uploadBtn} onPress={pickImage}>
        <Text style={styles.uploadBtnText}>
          {selectedImage ? 'Change Image' : 'Select Image'}
        </Text>
      </TouchableOpacity>

      {selectedImage && (
        <View style={styles.preview}>
          <Image source={{ uri: selectedImage.uri }} style={styles.previewImage} />
        </View>
      )}

      {selectedImage && !processing && (
        <TouchableOpacity 
          style={styles.processBtn} 
          onPress={submitForProcessing}
          disabled={uploading}
        >
          {uploading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.processBtnText}>Upscale Image (2x)</Text>
          )}
        </TouchableOpacity>
      )}

      {processing && (
        <View style={styles.processing}>
          <ActivityIndicator size="large" color="#007AFF" />
          <Text style={styles.processingText}>Processing...</Text>
        </View>
      )}

      {result && (
        <View style={styles.result}>
          <Text style={styles.successText}>Processing Complete!</Text>
          <TouchableOpacity style={styles.downloadBtn} onPress={downloadResult}>
            <Text style={styles.downloadBtnText}>Download Result</Text>
          </TouchableOpacity>
        </View>
      )}
    </ScrollView>
  );
};

const styles = {
  container: { flex: 1, padding: 20, backgroundColor: '#fff' },
  title: { fontSize: 32, fontWeight: 'bold', textAlign: 'center', marginTop: 40 },
  subtitle: { fontSize: 16, color: '#666', textAlign: 'center', marginBottom: 30 },
  uploadBtn: { backgroundColor: '#007AFF', padding: 15, borderRadius: 10, alignItems: 'center' },
  uploadBtnText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  preview: { marginTop: 20, alignItems: 'center' },
  previewImage: { width: 200, height: 200, resizeMode: 'contain', borderRadius: 10 },
  processBtn: { backgroundColor: '#34C759', padding: 15, borderRadius: 10, alignItems: 'center', marginTop: BtnText: { color: '#fff', fontSize:20 },
  process 16, fontWeight: '600' },
  processing: { marginTop: 30, alignItems: 'center' },
  processingText: { marginTop: 10, fontSize: 16, color: '#666' },
  result: { marginTop: 30, alignItems: 'center' },
  successText: { fontSize: 18, color: '#34C759', marginBottom: 15 },
  downloadBtn: { backgroundColor: '#007AFF', padding: 15, borderRadius: 10 },
  downloadBtnText: { color: '#fff', fontSize: 16 },
};

export default HomeScreen;
