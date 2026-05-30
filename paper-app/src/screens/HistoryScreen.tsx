import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  ActivityIndicator,
  SafeAreaView,
  RefreshControl,
  TouchableOpacity,
  Modal,
  Image,
  ScrollView,
} from 'react-native';
import { recordApi, PaperRecord, recordApi as api } from '../api';
import { RecordCard } from '../components/RecordCard';
import { ScoreIndicator } from '../components/ScoreIndicator';
import { formatDate, formatScore } from '../utils/storage';

export const HistoryScreen: React.FC = () => {
  const [records, setRecords] = useState<PaperRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState<PaperRecord | null>(null);
  const [filter, setFilter] = useState<'all' | 'qualified' | 'unqualified'>('all');

  const loadRecords = useCallback(async () => {
    try {
      const params: any = { limit: 50 };
      if (filter === 'qualified') params.is_qualified = true;
      if (filter === 'unqualified') params.is_qualified = false;

      const response = await recordApi.list(params);
      setRecords(response.data);
    } catch (error) {
      console.error('Failed to load records:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [filter]);

  useEffect(() => {
    loadRecords();
  }, [loadRecords]);

  const onRefresh = () => {
    setRefreshing(true);
    loadRecords();
  };

  const stats = {
    total: records.length,
    qualified: records.filter((r) => r.is_qualified).length,
    passRate:
      records.length > 0
        ? ((records.filter((r) => r.is_qualified).length / records.length) * 100).toFixed(1)
        : '0',
  };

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
      <View style={styles.statsBar}>
        <View style={styles.statItem}>
          <Text style={styles.statValue}>{stats.total}</Text>
          <Text style={styles.statLabel}>总记录</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}>
          <Text style={[styles.statValue, { color: '#2ecc71' }]}>{stats.qualified}</Text>
          <Text style={styles.statLabel}>合格</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}>
          <Text style={styles.statValue}>{stats.passRate}%</Text>
          <Text style={styles.statLabel}>合格率</Text>
        </View>
      </View>

      <View style={styles.filterBar}>
        {(['all', 'qualified', 'unqualified'] as const).map((f) => (
          <TouchableOpacity
            key={f}
            style={[styles.filterButton, filter === f && styles.filterButtonActive]}
            onPress={() => setFilter(f)}
          >
            <Text
              style={[
                styles.filterButtonText,
                filter === f && styles.filterButtonTextActive,
              ]}
            >
              {f === 'all' ? '全部' : f === 'qualified' ? '合格' : '不合格'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <FlatList
        data={records}
        keyExtractor={(item) => item.id.toString()}
        renderItem={({ item }) => (
          <RecordCard
            record={{
              ...item,
              master_name: item.master?.name,
            }}
            onPress={() => setSelectedRecord(item)}
          />
        )}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={['#8b4513']}
          />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>暂无记录</Text>
          </View>
        }
      />

      <Modal
        visible={!!selectedRecord}
        animationType="slide"
        onRequestClose={() => setSelectedRecord(null)}
      >
        {selectedRecord && (
          <SafeAreaView style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <TouchableOpacity onPress={() => setSelectedRecord(null)}>
                <Text style={styles.closeButton}>关闭</Text>
              </TouchableOpacity>
              <Text style={styles.modalTitle}>记录详情</Text>
              <View style={{ width: 40 }} />
            </View>

            <ScrollView style={styles.modalContent}>
              <Image
                source={{ uri: api.getImageUrl(selectedRecord.image_path) }}
                style={styles.detailImage}
              />

              <View style={styles.detailSection}>
                <View style={styles.detailHeader}>
                  <Text style={styles.masterName}>
                    {selectedRecord.master?.name || `师傅ID: ${selectedRecord.master_id}`}
                  </Text>
                  <View
                    style={[
                      styles.qualificationBadge,
                      {
                        backgroundColor: selectedRecord.is_qualified ? '#2ecc71' : '#e74c3c',
                      },
                    ]}
                  >
                    <Text style={styles.qualificationText}>
                      {selectedRecord.is_qualified ? '合格' : '不合格'}
                    </Text>
                  </View>
                </View>
                <Text style={styles.detailTime}>{formatDate(selectedRecord.created_at)}</Text>
              </View>

              <View style={styles.scoresSection}>
                <ScoreIndicator
                  score={selectedRecord.overall_score}
                  label="综合评分"
                  size="large"
                />
              </View>

              <View style={styles.subScoresSection}>
                <View style={styles.subScoreItem}>
                  <ScoreIndicator
                    score={selectedRecord.thickness_uniformity}
                    label="厚度均匀度"
                  />
                </View>
                <View style={styles.subScoreItem}>
                  <ScoreIndicator
                    score={selectedRecord.viscosity_score}
                    label="黏稠度"
                  />
                </View>
                <View style={styles.subScoreItem}>
                  <ScoreIndicator
                    score={selectedRecord.water_flow_score}
                    label="水流状态"
                  />
                </View>
              </View>

              <View style={styles.analysisSection}>
                <Text style={styles.sectionTitle}>分析结果</Text>
                <Text style={styles.analysisText}>{selectedRecord.analysis_result}</Text>
              </View>

              <View style={styles.scoreDetailSection}>
                <Text style={styles.sectionTitle}>详细评分</Text>
                <View style={styles.scoreRow}>
                  <Text style={styles.scoreLabel}>厚度均匀度</Text>
                  <Text style={styles.scoreValue}>
                    {formatScore(selectedRecord.thickness_uniformity)}
                  </Text>
                </View>
                <View style={styles.scoreRow}>
                  <Text style={styles.scoreLabel}>纸浆黏稠度</Text>
                  <Text style={styles.scoreValue}>
                    {formatScore(selectedRecord.viscosity_score)}
                  </Text>
                </View>
                <View style={styles.scoreRow}>
                  <Text style={styles.scoreLabel}>水流状态</Text>
                  <Text style={styles.scoreValue}>
                    {formatScore(selectedRecord.water_flow_score)}
                  </Text>
                </View>
                <View style={[styles.scoreRow, styles.totalScoreRow]}>
                  <Text style={styles.scoreLabel}>综合评分</Text>
                  <Text
                    style={[
                      styles.scoreValue,
                      styles.totalScoreValue,
                      {
                        color: selectedRecord.is_qualified ? '#2ecc71' : '#e74c3c',
                      },
                    ]}
                  >
                    {formatScore(selectedRecord.overall_score)}
                  </Text>
                </View>
              </View>
            </ScrollView>
          </SafeAreaView>
        )}
      </Modal>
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
  statsBar: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
  },
  statLabel: {
    fontSize: 12,
    color: '#999',
    marginTop: 4,
  },
  statDivider: {
    width: 1,
    backgroundColor: '#eee',
  },
  filterBar: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  filterButton: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: 6,
    marginHorizontal: 4,
  },
  filterButtonActive: {
    backgroundColor: '#8b4513',
  },
  filterButtonText: {
    fontSize: 14,
    color: '#666',
  },
  filterButtonTextActive: {
    color: '#fff',
    fontWeight: '600',
  },
  list: {
    paddingVertical: 8,
    flexGrow: 1,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 64,
  },
  emptyText: {
    color: '#999',
    fontSize: 16,
  },
  modalContainer: {
    flex: 1,
    backgroundColor: '#fff',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  closeButton: {
    color: '#8b4513',
    fontSize: 16,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  modalContent: {
    flex: 1,
  },
  detailImage: {
    width: '100%',
    height: 300,
    backgroundColor: '#f0f0f0',
  },
  detailSection: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  detailHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  masterName: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  qualificationBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 4,
  },
  qualificationText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  detailTime: {
    fontSize: 14,
    color: '#999',
  },
  scoresSection: {
    padding: 16,
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  subScoresSection: {
    flexDirection: 'row',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  subScoreItem: {
    flex: 1,
  },
  analysisSection: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 12,
  },
  analysisText: {
    fontSize: 15,
    color: '#666',
    lineHeight: 24,
  },
  scoreDetailSection: {
    padding: 16,
  },
  scoreRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  scoreLabel: {
    fontSize: 15,
    color: '#666',
  },
  scoreValue: {
    fontSize: 15,
    fontWeight: '600',
    color: '#333',
  },
  totalScoreRow: {
    marginTop: 8,
    borderTopWidth: 2,
    borderTopColor: '#8b4513',
    borderBottomWidth: 0,
  },
  totalScoreValue: {
    fontSize: 20,
  },
});
