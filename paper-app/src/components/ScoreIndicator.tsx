import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

interface ScoreIndicatorProps {
  score: number;
  label: string;
  size?: 'small' | 'large';
}

export const ScoreIndicator: React.FC<ScoreIndicatorProps> = ({
  score,
  label,
  size = 'small',
}) => {
  const percentage = Math.round(score * 100);
  const isLarge = size === 'large';

  const getColor = (val: number) => {
    if (val >= 85) return '#2ecc71';
    if (val >= 70) return '#3498db';
    if (val >= 55) return '#f39c12';
    return '#e74c3c';
  };

  const color = getColor(percentage);

  return (
    <View style={[styles.container, isLarge && styles.containerLarge]}>
      <Text style={[styles.score, isLarge && styles.scoreLarge, { color }]}>
        {percentage}%
      </Text>
      <Text style={[styles.label, isLarge && styles.labelLarge]}>{label}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    padding: 8,
  },
  containerLarge: {
    padding: 16,
  },
  score: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  scoreLarge: {
    fontSize: 32,
  },
  label: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
  },
  labelLarge: {
    fontSize: 14,
    marginTop: 8,
  },
});
