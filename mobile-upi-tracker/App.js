import React, { useState, useEffect, useCallback } from 'react';
import { StyleSheet, Text, View, ScrollView, Alert, Platform, PermissionsAndroid, ActivityIndicator, RefreshControl, Animated } from 'react-native';
import SmsListener from 'react-native-android-sms-listener';

// !! IMPORTANT !!
// Replace this with your public Render server URL
const BACKEND_URL = 'https://upi-expense-tracker-w8lv.onrender.com';

export default function App() {
  const [transactions, setTransactions] = useState([]);
  const [status, setStatus] = useState('Requesting SMS permission...');
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const fadeAnim = new Animated.Value(0); // For new item animation

  // --- API & DATA FUNCTIONS ---
  const processSms = async (smsBody) => { /* ... same as before ... */ };

  const fetchTransactions = async () => {
    try {
      const response = await fetch(`${BACKEND_URL}/api/transactions`);
      const data = await response.json();
      setTransactions(data);
    } catch (error) {
      console.error(error);
      Alert.alert("Error", "Could not fetch transactions from the server.");
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  // --- PULL-TO-REFRESH LOGIC ---
  const onRefresh = useCallback(() => {
    setIsRefreshing(true);
    fetchTransactions();
  }, []);

  // --- SMS LISTENER SETUP ---
  useEffect(() => { /* ... same SMS listener setup as before ... */ }, []);

  // --- INITIAL DATA LOAD ---
  useEffect(() => {
    setIsLoading(true);
    fetchTransactions();
  }, []);

  // --- RENDER ---
  if (isLoading) {
    return (
      <View style={[styles.container, styles.centerContent]}>
        <ActivityIndicator size="large" color="#6a5acd" />
        <Text style={styles.status}>Fetching transactions...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.header}>UPI Expense Tracker</Text>
      <Text style={styles.status}>{status}</Text>
      <Text style={styles.subHeader}>Recent Transactions</Text>
      <ScrollView
        style={styles.list}
        refreshControl={
          <RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} colors={["#6a5acd"]} />
        }
      >
        {transactions.length === 0 ? (
          <Text style={styles.emptyText}>No transactions found.</Text>
        ) : (
          transactions.map(tx => (
            <View key={tx.id} style={styles.transactionItem}>
              <View>
                <Text style={styles.merchant}>{tx.merchant_name}</Text>
                <Text style={styles.category}>{tx.category}</Text>
              </View>
              <Text style={styles.amount}>- ₹{parseFloat(tx.amount).toFixed(2)}</Text>
            </View>
          ))
        )}
      </ScrollView>
    </View>
  );
}

// --- FULL FUNCTIONS & STYLES (Paste these in) ---

// (This is a placeholder, you'll need to paste the full functions from the previous version)
const processSms = async (smsBody) => { /* ... same as before ... */ };
useEffect(() => {
  const requestSmsPermission = async () => {
    if (Platform.OS === 'android') {
      try {
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.READ_SMS,
          {
            title: "UPI Tracker SMS Permission",
            message: "This app needs access to your SMS to automatically track expenses.",
            buttonPositive: "OK"
          }
        );
        if (granted === PermissionsAndroid.RESULTS.GRANTED) {
          setStatus('Permission granted! Listening for SMS...');
          SmsListener.addListener(message => processSms(message.body));
        } else {
          setStatus('SMS permission denied.');
        }
      } catch (err) {
        console.warn(err);
        setStatus('Error requesting permission.');
      }
    }
  };
  requestSmsPermission();
}, []);


const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#e6e6fa',
    paddingTop: Platform.OS === 'android' ? 60 : 40,
    paddingHorizontal: 20,
  },
  centerContent: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    fontSize: 28,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 10,
    color: '#4a2b6e',
  },
  status: {
    textAlign: 'center',
    color: '#5e3a96',
    marginBottom: 20,
    fontStyle: 'italic',
  },
  subHeader: {
    fontSize: 20,
    fontWeight: '600',
    marginBottom: 10,
    color: '#4a2b6e',
  },
  list: {
    flex: 1,
  },
  transactionItem: {
    backgroundColor: '#fff',
    padding: 15,
    borderRadius: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  merchant: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#3f1e71',
  },
  category: {
    fontSize: 14,
    color: '#6a5acd',
  },
  amount: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#e74c3c',
  },
  emptyText: {
    textAlign: 'center',
    marginTop: 50,
    fontSize: 16,
    color: '#5e3a96',
  }
});