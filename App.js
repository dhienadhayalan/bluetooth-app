import React, { useState, useEffect } from "react";
import { SafeAreaView, View, Text, Button, FlatList, StyleSheet, PermissionsAndroid, Platform } from "react-native";
import { BleManager } from "react-native-ble-plx";

export default function App() {
  const [manager] = useState(new BleManager());
  const [devices, setDevices] = useState([]);
  const [connectedDevice, setConnectedDevice] = useState(null);
  const [log, setLog] = useState([]);

  useEffect(() => {
    if (Platform.OS === "android" && Platform.Version >= 23) {
      PermissionsAndroid.requestMultiple([
        PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN,
        PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT,
        PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
      ]);
    }
    return () => manager.destroy();
  }, []);

  const addLog = (msg) => setLog((prev) => [msg, ...prev]);

  const startScan = () => {
    addLog("Scanning for devices...");
    setDevices([]);
    manager.startDeviceScan(null, null, (error, device) => {
      if (error) {
        addLog("Scan error: " + error.message);
        return;
      }
      if (device && device.name && !devices.find((d) => d.id === device.id)) {
        setDevices((prev) => [...prev, device]);
      }
    });

    setTimeout(() => {
      manager.stopDeviceScan();
      addLog("Scan stopped.");
    }, 10000);
  };

  const connectToDevice = async (device) => {
    addLog(`Connecting to ${device.name}...`);
    try {
      const connected = await manager.connectToDevice(device.id);
      await connected.discoverAllServicesAndCharacteristics();
      setConnectedDevice(connected);
      addLog(`Connected to ${connected.name}`);
    } catch (e) {
      addLog("Connection failed: " + e.message);
    }
  };

  const disconnect = async () => {
    if (connectedDevice) {
      await manager.cancelDeviceConnection(connectedDevice.id);
      addLog("Disconnected.");
      setConnectedDevice(null);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.title}>🔵 Bluetooth Device Scanner</Text>

      {!connectedDevice ? (
        <>
          <Button title="Scan for Devices" onPress={startScan} />
          <FlatList
            data={devices}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => (
              <View style={styles.deviceItem}>
                <Text style={styles.deviceName}>{item.name}</Text>
                <Button title="Connect" onPress={() => connectToDevice(item)} />
              </View>
            )}
          />
        </>
      ) : (
        <>
          <Text style={styles.connected}>Connected to: {connectedDevice.name}</Text>
          <Button title="Disconnect" color="red" onPress={disconnect} />
        </>
      )}

      <View style={styles.logBox}>
        <Text style={styles.logTitle}>Logs:</Text>
        {log.map((l, i) => (
          <Text key={i} style={styles.logText}>{l}</Text>
        ))}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0b1220",
    padding: 20,
  },
  title: {
    fontSize: 22,
    color: "#38bdf8",
    fontWeight: "bold",
    marginBottom: 10,
  },
  deviceItem: {
    padding: 10,
    borderBottomWidth: 1,
    borderColor: "#1e293b",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  deviceName: {
    color: "#fff",
  },
  connected: {
    color: "#16a34a",
    fontSize: 16,
    marginVertical: 10,
  },
  logBox: {
    backgroundColor: "#1e293b",
    marginTop: 15,
    padding: 10,
    borderRadius: 8,
    flex: 1,
  },
  logTitle: {
    color: "#38bdf8",
    fontWeight: "bold",
    marginBottom: 6,
  },
  logText: {
    color: "#e2e8f0",
    fontSize: 12,
  },
});
