import dayjs from 'dayjs';

export const formatDate = (dateString: string): string => {
  return dayjs(dateString).format('YYYY-MM-DD HH:mm:ss');
};

export const formatScore = (score: number): string => {
  return (score * 100).toFixed(1) + '%';
};

export const getScoreColor = (score: number): string => {
  const percentage = score * 100;
  if (percentage >= 85) return '#52c41a';
  if (percentage >= 70) return '#1890ff';
  if (percentage >= 55) return '#faad14';
  return '#f5222d';
};

export const getStatusColor = (qualified: boolean): string => {
  return qualified ? '#52c41a' : '#f5222d';
};

export const getStatusText = (qualified: boolean): string => {
  return qualified ? '合格' : '不合格';
};
