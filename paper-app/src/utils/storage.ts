import AsyncStorage from '@react-native-async-storage/async-storage';
import { Master } from '../api';

const SELECTED_MASTER_KEY = '@selected_master';
const TOKEN_KEY = 'token';

export const saveToken = async (token: string): Promise<void> => {
  await AsyncStorage.setItem(TOKEN_KEY, token);
};

export const getToken = async (): Promise<string | null> => {
  return await AsyncStorage.getItem(TOKEN_KEY);
};

export const removeToken = async (): Promise<void> => {
  await AsyncStorage.removeItem(TOKEN_KEY);
};

export const saveSelectedMaster = async (master: Master): Promise<void> => {
  await AsyncStorage.setItem(SELECTED_MASTER_KEY, JSON.stringify(master));
};

export const getSelectedMaster = async (): Promise<Master | null> => {
  const data = await AsyncStorage.getItem(SELECTED_MASTER_KEY);
  return data ? JSON.parse(data) : null;
};

export const removeSelectedMaster = async (): Promise<void> => {
  await AsyncStorage.removeItem(SELECTED_MASTER_KEY);
};

export const formatDate = (dateString: string): string => {
  const date = new Date(dateString);
  return date.toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const formatScore = (score: number): string => {
  return (score * 100).toFixed(1) + '%';
};
