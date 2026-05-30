import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  SafeAreaView,
} from 'react-native';
import { masterApi, Master } from '../api';
import { saveSelectedMaster, getSelectedMaster } from '../utils/storage';

interface MasterSelectScreenProps {
  onMasterSelected: (master: Master) => void;
}

export const MasterSelectScreen: React.FC<MasterSelectScreenProps> = ({
  onMasterSelected,
}) => {
  const [masters, setMasters] = useState<Master[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState<number | null>(null);

  useEffect(() => {
    loadMasters();
    checkSelectedMaster();
  }, []);

  const checkSelectedMaster = async () => {
    const saved = await getSelectedMaster();
    if (saved) {
      setSelectedId(saved.id);
    }
  };

  const loadMasters = async () => {
    try {
      const response = await masterApi.list();
      setMasters(response.data.filter((m) => m.is_active));
    } catch (error) {
      Alert.alert('错误', '加载师傅列表失败');
    } finally {
      setLoading(false);
    }
  };

  const handleSelect = async (master: Master) => {
    setSelectedId(master.id);
    await saveSelectedMaster(master);
    setTimeout(() => {
      onMasterSelected(master);
    }, 300);
  };

  const renderItem = ({ item }: { item: Master }) => (
    <TouchableOpacity
      style={[
        styles.masterItem,
        selectedId === item.id && styles.masterItemSelected,
      ]}
      onPress={() => handleSelect(item)}
    >
      <View style={styles.avatar}>
        <Text style={styles.avatarText}>{item.name.charAt(0)}</Text>
      </View>
      <View style={styles.masterInfo}>
        <Text style={styles.masterName}>{item.name}</Text>
        <Text style={styles.masterDetail}>工号: {item.employee_id}</Text>
        <Text style={styles.masterDetail}>
          从业 {item.experience_years} 年 · {item.phone || '暂无电话'}
        </Text>
      </View>
      {selectedId === item.id && <View style={styles.checkIcon} />}
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#8b4513" />
        <Text style={styles.loadingText}>加载中...</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>请选择当前捞纸师傅</Text>
        <Text style={styles.subtitle}>选择后将记录该师傅的捞纸操作</Text>
      </View>
      <FlatList
        data={masters}
        keyExtractor={(item) => item.id.toString()}
        renderItem={renderItem}
        contentContainerStyle={styles.list}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f0e8',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f5f0e8',
  },
  loadingText: {
    marginTop: 12,
    color: '#666',
  },
  header: {
    padding: 24,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  subtitle: {
    fontSize: 14,
    color: '#999',
    marginTop: 4,
  },
  list: {
    padding: 16,
  },
  masterItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  masterItemSelected: {
    borderColor: '#8b4513',
    backgroundColor: '#fff8f0',
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#8b4513',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    color: '#fff',
    fontSize: 20,
    fontWeight: 'bold',
  },
  masterInfo: {
    flex: 1,
    marginLeft: 16,
  },
  masterName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4,
  },
  masterDetail: {
    fontSize: 13,
    color: '#999',
    marginTop: 2,
  },
  checkIcon: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#2ecc71',
    borderWidth: 3,
    borderColor: '#fff',
  },
});
