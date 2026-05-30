import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image } from 'react-native';
import { PaperRecord, recordApi } from '../api';
import { formatDate, formatScore } from '../utils/storage';

interface RecordCardProps {
  record: PaperRecord;
  onPress?: () => void;
}

export const RecordCard: React.FC<RecordCardProps> = ({ record, onPress }) => {
  const getStatusColor = (qualified: boolean) => {
    return qualified ? '#2ecc71' : '#e74c3c';
  };

  const getStatusText = (qualified: boolean) => {
    return qualified ? '合格' : '不合格';
  };

  return (
    <TouchableOpacity
      style={styles.card}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <Image
        source={{ uri: recordApi.getImageUrl(record.image_path) }}
        style={styles.image}
      />
      <View style={styles.content}>
        <View style={styles.header}>
          <Text style={styles.masterName}>{record.master_name || `ID: ${record.master_id}`}</Text>
          <View
            style={[
              styles.statusBadge,
              { backgroundColor: getStatusColor(record.is_qualified) },
            ]}
          >
            <Text style={styles.statusText}>{getStatusText(record.is_qualified)}</Text>
          </View>
        </View>
        <Text style={styles.time}>{formatDate(record.created_at)}</Text>
        <View style={styles.scores}>
          <View style={styles.scoreItem}>
            <Text style={styles.scoreLabel}>综合</Text>
            <Text style={[styles.scoreValue, { color: getStatusColor(record.is_qualified) }]}>
              {formatScore(record.overall_score)}
            </Text>
          </View>
          <View style={styles.scoreItem}>
            <Text style={styles.scoreLabel}>厚度</Text>
            <Text style={styles.scoreValue}>{formatScore(record.thickness_uniformity)}</Text>
          </View>
          <View style={styles.scoreItem}>
            <Text style={styles.scoreLabel}>黏稠度</Text>
            <Text style={styles.scoreValue}>{formatScore(record.viscosity_score)}</Text>
          </View>
          <View style={styles.scoreItem}>
            <Text style={styles.scoreLabel}>水流</Text>
            <Text style={styles.scoreValue}>{formatScore(record.water_flow_score)}</Text>
          </View>
        </View>
        <Text style={styles.analysis} numberOfLines={2}>{record.analysis_result}</Text>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    marginHorizontal: 16,
    marginVertical: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    overflow: 'hidden',
  },
  image: {
    width: '100%',
    height: 150,
    backgroundColor: '#f0f0f0',
  },
  content: {
    padding: 12,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  masterName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  statusText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '500',
  },
  time: {
    fontSize: 12,
    color: '#999',
    marginBottom: 8,
  },
  scores: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  scoreItem: {
    alignItems: 'center',
  },
  scoreLabel: {
    fontSize: 11,
    color: '#999',
    marginBottom: 2,
  },
  scoreValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
  },
  analysis: {
    fontSize: 12,
    color: '#666',
    lineHeight: 18,
  },
});
