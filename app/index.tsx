import { MaterialIcons } from '@expo/vector-icons';
import axios from 'axios';
import { BarcodeScanningResult, Camera, CameraView } from 'expo-camera';
import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Platform, SafeAreaView, StyleSheet, Text, View } from 'react-native';

interface ProductInfo {
  product_name: string;
  status: string;
  location: string;
}

export default function App() {
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const [scanned, setScanned] = useState(false);
  const [barcodeData, setBarcodeData] = useState<string | null>(null);
  const [productInfo, setProductInfo] = useState<ProductInfo | null>(null);
  const [statusMessage, setStatusMessage] = useState('Okumaya çalışılıyor...');
  const [statusColor, setStatusColor] = useState('#ffb300'); // Sarı
  const [isLoading, setIsLoading] = useState(false);
  
  const lastProcessedBarcodeRef = useRef<string | null>(null); 
  const scannedBarcodesRef = useRef<Set<string>>(new Set()); 

  useEffect(() => {
    (async () => {
      const { status } = await Camera.requestCameraPermissionsAsync();
      setHasPermission(status === 'granted');
      if (status !== 'granted') {
        setStatusMessage('Kamera izni verilmedi. Ayarlardan izin verin.');
        setStatusColor('#e53935'); // Kırmızı
      }
    })();
  }, []);

  const handleBarCodeScanned = async (result: BarcodeScanningResult) => {
    const data = result.data;
    if (scanned) return; 
    setScanned(true);

    if (lastProcessedBarcodeRef.current === data) {
      if (scannedBarcodesRef.current.has(data)) {
        setStatusMessage(`Barkod tekrar okundu: ${data}`);
        setStatusColor('#2196f3');
      } else {
        // Hata veren barkodu tekrar oku, yeni bir arama başlat
        // Bu durumda mevcut mesajın korunmasını sağlıyoruz
      }
      setTimeout(() => setScanned(false), 2000); 
      return;
    }
    
    // Yeni bir barkod okundu, işlemi başlat
    setIsLoading(true);
    setProductInfo(null);
    setBarcodeData(data);
    lastProcessedBarcodeRef.current = data;

    try {
      const response = await axios.get(`http://192.168.40.235:3000/api/products/${data}`);
      const info = response.data;
      setProductInfo(info);
      setStatusMessage(`Ürün bulundu: ${info.product_name}`);
      setStatusColor('#4caf50');
      scannedBarcodesRef.current.add(data);
    } catch (error: any) {
      setProductInfo(null);
      setStatusMessage(`Hata: Ürün bulunamadı: ${data}`);
      setStatusColor('#e53935');
    } finally {
      setIsLoading(false);
      setTimeout(() => setScanned(false), 2000);
    }
  };

  if (hasPermission === null) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color="#4caf50" />
        <Text style={styles.statusText}>İzinler kontrol ediliyor...</Text>
      </View>
    );
  }

  if (hasPermission === false) {
    return (
      <View style={styles.container}>
        <Text style={styles.statusText}>Kamera erişimi reddedildi. Ayarlardan izin verin.</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.scannerContainer}>
        <CameraView
          barcodeScannerSettings={{
            barcodeTypes: ['ean13', 'upc_a', 'code128', 'code39'],
          }}
          onBarcodeScanned={scanned ? undefined : handleBarCodeScanned}
          style={StyleSheet.absoluteFillObject}
          facing="back"
        />
        {scanned && (
          <View style={[styles.highlightBox, { borderColor: statusColor }]} />
        )}
      </View>

      <View style={[styles.status, { backgroundColor: statusColor }]}>
        <MaterialIcons name="info" size={24} color="#fff" style={{ marginRight: 8 }} />
        <Text style={styles.statusText}>{statusMessage}</Text>
      </View>

      {isLoading && (
        <View style={styles.loading}>
          <ActivityIndicator size="large" color="#4caf50" />
          <Text style={styles.loadingText}>Yükleniyor...</Text>
        </View>
      )}

      {productInfo && !isLoading && (
        <View style={styles.productInfo}>
          <Text style={styles.infoText}>
            <Text style={styles.bold}>Barkod: </Text>
            {barcodeData}
          </Text>
          <Text style={styles.infoText}>
            <Text style={styles.bold}>Ürün Adı: </Text>
            {productInfo.product_name}
          </Text>
          <Text style={styles.infoText}>
            <Text style={styles.bold}>Durum: </Text>
            {productInfo.status}
          </Text>
          <Text style={styles.infoText}>
            <Text style={styles.bold}>Konum: </Text>
            {productInfo.location}
          </Text>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#121212',
    alignItems: 'center',
    padding: 15,
    paddingTop: Platform.OS === 'android' ? 40 : 0,
  },
  scannerContainer: {
    width: '100%',
    height: '60%',
    overflow: 'hidden',
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#333',
    marginBottom: 15,
  },
  highlightBox: {
    position: 'absolute',
    top: '20%',
    left: '10%',
    width: '80%',
    height: '60%',
    borderWidth: 3,
    borderRadius: 10,
  },
  status: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    width: '90%',
    justifyContent: 'center',
  },
  statusText: {
    color: '#fff',
    fontWeight: '500',
    fontSize: 15,
    textAlign: 'center',
  },
  productInfo: {
    marginTop: 15,
    padding: 15,
    backgroundColor: '#1f1f1f',
    borderRadius: 10,
    width: '90%',
  },
  infoText: {
    color: '#f5f5f5',
    fontSize: 15,
    marginVertical: 5,
  },
  bold: {
    color: '#4caf50',
    fontWeight: 'bold',
  },
  loading: {
    marginTop: 15,
    alignItems: 'center',
  },
  loadingText: {
    color: '#fff',
    marginTop: 8,
    fontSize: 15,
  },
});