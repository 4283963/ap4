import React, { useState, useEffect, useRef } from 'react';
import { Row, Col, Card, List, Tag, Progress, Spin, Switch, Button, Alert, message } from 'antd';
import {
  FileTextOutlined,
  CheckCircleOutlined,
  TeamOutlined,
  TrendingUpOutlined,
  RiseOutlined,
  FallOutlined,
  ThunderboltOutlined,
  ReloadOutlined,
  WarningOutlined,
} from '@ant-design/icons';
import ReactECharts from 'echarts-for-react';
import { statsApi, SummaryStats, DailyStats, MasterStats, autoFeedApi, AutoFeedStatus } from '../api';
import { formatScore, getScoreColor, getStatusColor, formatDate } from '../utils';

export const DashboardPage: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState<SummaryStats | null>(null);
  const [dailyStats, setDailyStats] = useState<DailyStats[]>([]);
  const [masterStats, setMasterStats] = useState<MasterStats[]>([]);
  const [autoFeedStatus, setAutoFeedStatus] = useState<AutoFeedStatus | null>(null);
  const [togglingFeed, setTogglingFeed] = useState(false);
  const [feeding, setFeeding] = useState(false);

  const intervalRef = useRef<number | null>(null);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    loadData();
    intervalRef.current = window.setInterval(loadData, 30000);

    return () => {
      isMountedRef.current = false;
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, []);

  const loadData = async () => {
    try {
      const [summaryRes, dailyRes, masterRes, feedRes] = await Promise.all([
        statsApi.summary(),
        statsApi.daily(14),
        statsApi.masters(),
        autoFeedApi.getStatus(),
      ]);

      if (!isMountedRef.current) return;

      setSummary(summaryRes.data);
      setDailyStats(dailyRes.data);
      setMasterStats(masterRes.data);
      setAutoFeedStatus(feedRes.data);
    } catch (error) {
      if (!isMountedRef.current) return;
      console.error('Failed to load dashboard data:', error);
    } finally {
      if (isMountedRef.current) {
        setLoading(false);
      }
    }
  };

  const toggleAutoFeed = async (enabled: boolean) => {
    setTogglingFeed(true);
    try {
      const res = await autoFeedApi.toggle(enabled);
      setAutoFeedStatus((prev) => prev ? { ...prev, enabled } : null);
      message.success(res.data.message);
    } catch (error: any) {
      message.error(error.response?.data?.detail || '操作失败');
    } finally {
      setTogglingFeed(false);
    }
  };

  const handleManualFeed = async () => {
    setFeeding(true);
    try {
      const res = await autoFeedApi.manualFeed();
      if (res.data.success) {
        message.success(res.data.message);
      } else {
        message.warning(res.data.message);
      }
      const feedRes = await autoFeedApi.getStatus();
      setAutoFeedStatus(feedRes.data);
    } catch (error: any) {
      message.error(error.response?.data?.detail || '操作失败');
    } finally {
      setFeeding(false);
    }
  };

  const refreshFeedStatus = async () => {
    try {
      const feedRes = await autoFeedApi.getStatus();
      setAutoFeedStatus(feedRes.data);
    } catch (error) {
      console.error('Failed to refresh feed status:', error);
    }
  };

  const getChartOption = () => ({
    tooltip: {
      trigger: 'axis',
      backgroundColor: 'rgba(255, 255, 255, 0.95)',
      borderColor: '#e8dcc8',
      textStyle: { color: '#333' },
    },
    legend: {
      data: ['捞纸数量', '合格数量', '合格率'],
      top: 0,
    },
    grid: {
      left: '3%',
      right: '4%',
      bottom: '3%',
      top: '15%',
      containLabel: true,
    },
    xAxis: {
      type: 'category',
      data: dailyStats.map((d) => d.date.slice(5)),
      axisLine: { lineStyle: { color: '#d4c4a8' } },
    },
    yAxis: [
      {
        type: 'value',
        name: '数量',
        axisLine: { lineStyle: { color: '#d4c4a8' } },
      },
      {
        type: 'value',
        name: '合格率(%)',
        min: 0,
        max: 100,
        axisLine: { lineStyle: { color: '#d4c4a8' } },
      },
    ],
    series: [
      {
        name: '捞纸数量',
        type: 'bar',
        data: dailyStats.map((d) => d.total_count),
        itemStyle: { color: '#b8a586' },
        barWidth: 20,
      },
      {
        name: '合格数量',
        type: 'bar',
        data: dailyStats.map((d) => d.qualified_count),
        itemStyle: { color: '#52c41a' },
        barWidth: 20,
      },
      {
        name: '合格率',
        type: 'line',
        yAxisIndex: 1,
        data: dailyStats.map((d) => d.pass_rate),
        itemStyle: { color: '#8b4513' },
        lineStyle: { width: 3 },
        symbol: 'circle',
        symbolSize: 8,
      },
    ],
  });

  const getPieOption = () => ({
    tooltip: {
      trigger: 'item',
      formatter: '{b}: {c} ({d}%)',
    },
    series: [
      {
        type: 'pie',
        radius: ['50%', '70%'],
        avoidLabelOverlap: false,
        itemStyle: {
          borderRadius: 10,
          borderColor: '#fff',
          borderWidth: 2,
        },
        label: {
          show: true,
          position: 'outside',
          formatter: '{b}\n{d}%',
        },
        data: [
          { value: summary?.total.qualified_count || 0, name: '合格', itemStyle: { color: '#52c41a' } },
          {
            value: (summary?.total.total_count || 0) - (summary?.total.qualified_count || 0),
            name: '不合格',
            itemStyle: { color: '#f5222d' },
          },
        ],
      },
    ],
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Spin size="large" tip="加载中..." />
      </div>
    );
  }

  const StatCard = ({
    title,
    value,
    subValue,
    icon,
    color,
    trend,
  }: {
    title: string;
    value: string | number;
    subValue?: string;
    icon: React.ReactNode;
    color: string;
    trend?: 'up' | 'down';
  }) => (
    <Card className="stat-card border-0">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-gray-500 mb-2">{title}</p>
          <p className="text-3xl font-bold" style={{ color }}>
            {value}
          </p>
          {subValue && (
            <p className="text-sm text-gray-400 mt-2 flex items-center gap-1">
              {trend === 'up' && <RiseOutlined className="text-green-500" />}
              {trend === 'down' && <FallOutlined className="text-red-500" />}
              {subValue}
            </p>
          )}
        </div>
        <div
          className="w-14 h-14 rounded-xl flex items-center justify-center text-2xl"
          style={{ backgroundColor: `${color}15`, color }}
        >
          {icon}
        </div>
      </div>
    </Card>
  );

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-800 mb-2">数据概览</h2>
        <p className="text-gray-500">实时监控捞纸质量和师傅手艺表现</p>
      </div>

      <Card
        className="border-0"
        bodyStyle={{ padding: '20px 24px' }}
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-4">
            <div
              className="w-12 h-12 rounded-xl flex items-center justify-center text-2xl"
              style={{ backgroundColor: '#fff7e6', color: '#fa8c16' }}
            >
              <ThunderboltOutlined />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-semibold text-gray-800 m-0">纸浆自动加料联动</h3>
                {autoFeedStatus?.enabled && (
                  <Tag color="green">已开启</Tag>
                )}
              </div>
              <p className="text-sm text-gray-500 mt-1 m-0">
                连续 10 张厚度低于 {(autoFeedStatus?.thickness_threshold || 0.55) * 100} 分时，自动触发加料机添加新纸浆
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-600">自动加料开关</span>
              <Switch
                checked={autoFeedStatus?.enabled || false}
                onChange={toggleAutoFeed}
                loading={togglingFeed}
                checkedChildren="开启"
                unCheckedChildren="关闭"
              />
            </div>

            <Button
              type="primary"
              icon={<ReloadOutlined />}
              onClick={handleManualFeed}
              loading={feeding}
              style={{ backgroundColor: '#fa8c16', borderColor: '#fa8c16' }}
            >
              手动加料
            </Button>
          </div>
        </div>

        {autoFeedStatus && (
          <div className="mt-4 pt-4 border-t border-gray-100">
            <Row gutter={[24, 16]}>
              <Col xs={24} sm={8}>
                <div className="flex items-center gap-2">
                  <span className="text-gray-500">当前连续偏薄：</span>
                  <span
                    className={`font-bold text-lg ${
                      autoFeedStatus.consecutive_thin_count >= 5
                        ? 'text-orange-500'
                        : 'text-green-500'
                    }`}
                  >
                    {autoFeedStatus.consecutive_thin_count} 张
                  </span>
                  {autoFeedStatus.consecutive_thin_count >= 7 && (
                    <WarningOutlined className="text-orange-500" />
                  )}
                </div>
              </Col>
              <Col xs={24} sm={8}>
                <div className="flex items-center gap-2">
                  <span className="text-gray-500">触发阈值：</span>
                  <span className="font-semibold">10 张</span>
                </div>
              </Col>
              <Col xs={24} sm={8}>
                <div className="flex items-center gap-2">
                  <span className="text-gray-500">上次加料：</span>
                  <span>
                    {autoFeedStatus.last_feed_time
                      ? formatDate(autoFeedStatus.last_feed_time)
                      : '暂无记录'}
                  </span>
                  {autoFeedStatus.last_feed_time && (
                    <Tag color={autoFeedStatus.last_feed_success ? 'green' : 'red'}>
                      {autoFeedStatus.last_feed_success ? '成功' : '失败'}
                    </Tag>
                  )}
                </div>
              </Col>
            </Row>
          </div>
        )}

        {autoFeedStatus?.enabled && autoFeedStatus.consecutive_thin_count >= 7 && (
          <Alert
            message="即将触发自动加料"
            description={`已连续 ${autoFeedStatus.consecutive_thin_count} 张厚度偏薄，再 ${10 - autoFeedStatus.consecutive_thin_count} 张后将自动添加新纸浆`}
            type="warning"
            showIcon
            className="mt-4"
          />
        )}
      </Card>

      <Row gutter={[24, 24]}>
        <Col xs={24} sm={12} lg={6}>
          <StatCard
            title="今日捞纸"
            value={summary?.today.total_count || 0}
            subValue={`累计 ${summary?.total.total_count || 0} 张`}
            icon={<FileTextOutlined />}
            color="#1890ff"
            trend="up"
          />
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <StatCard
            title="今日合格"
            value={summary?.today.qualified_count || 0}
            subValue={`合格率 ${summary?.today.pass_rate || 0}%`}
            icon={<CheckCircleOutlined />}
            color="#52c41a"
            trend={summary && summary.today.pass_rate >= 85 ? 'up' : 'down'}
          />
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <StatCard
            title="在岗师傅"
            value={summary?.active_masters || 0}
            subValue="位师傅正在工作"
            icon={<TeamOutlined />}
            color="#8b4513"
          />
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <StatCard
            title="综合评分"
            value={`${summary?.today.avg_score ? formatScore(summary.today.avg_score) : '0%'}`}
            subValue={`累计平均分 ${summary?.total.avg_score ? formatScore(summary.total.avg_score) : '0%'}`}
            icon={<TrendingUpOutlined />}
            color={summary ? getScoreColor(summary.today.avg_score) : '#faad14'}
            trend={
              summary && summary.today.avg_score >= summary.total.avg_score ? 'up' : 'down'
            }
          />
        </Col>
      </Row>

      <Row gutter={[24, 24]}>
        <Col xs={24} lg={16}>
          <Card
            title="近两周趋势"
            className="border-0"
            bodyStyle={{ padding: '24px' }}
          >
            <ReactECharts option={getChartOption()} style={{ height: 350 }} />
          </Card>
        </Col>
        <Col xs={24} lg={8}>
          <Card
            title="质量分布"
            className="border-0"
            bodyStyle={{ padding: '24px' }}
          >
            <ReactECharts option={getPieOption()} style={{ height: 350 }} />
          </Card>
        </Col>
      </Row>

      <Row gutter={[24, 24]}>
        <Col xs={24} lg={12}>
          <Card
            title="师傅排名"
            className="border-0"
            bodyStyle={{ padding: 0 }}
          >
            <List
              dataSource={masterStats.sort((a, b) => b.today_pass_rate - a.today_pass_rate)}
              renderItem={(item, index) => (
                <List.Item
                  className="px-6 py-4 hover:bg-paper-50 transition-colors"
                  style={{
                    borderBottom: '1px solid #f0f0f0',
                  }}
                >
                  <div className="flex items-center w-full gap-4">
                    <div
                      className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-white ${
                        index === 0
                          ? 'bg-yellow-500'
                          : index === 1
                          ? 'bg-gray-400'
                          : index === 2
                          ? 'bg-orange-400'
                          : 'bg-gray-300'
                      }`}
                    >
                      {index + 1}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-semibold text-gray-800">{item.master_name}</span>
                        <Tag color="blue">{item.employee_id}</Tag>
                        <span className="text-xs text-gray-400">
                          {item.experience_years}年经验
                        </span>
                      </div>
                      <div className="flex items-center gap-4">
                        <span className="text-sm text-gray-500">
                          今日: {item.today_count}张
                        </span>
                        <span className="text-sm text-gray-500">
                          合格: {item.today_qualified}张
                        </span>
                      </div>
                    </div>
                    <div className="text-right">
                      <Progress
                        type="circle"
                        percent={item.today_pass_rate}
                        size={60}
                        strokeColor={getScoreColor(item.today_pass_rate / 100)}
                        format={(percent) => `${percent}%`}
                      />
                    </div>
                  </div>
                </List.Item>
              )}
            />
          </Card>
        </Col>

        <Col xs={24} lg={12}>
          <Card
            title="最近记录"
            className="border-0"
            bodyStyle={{ padding: 0 }}
          >
            <List
              dataSource={summary?.recent_records || []}
              renderItem={(item) => (
                <List.Item
                  className="px-6 py-4 hover:bg-paper-50 transition-colors"
                  style={{ borderBottom: '1px solid #f0f0f0' }}
                >
                  <div className="flex items-center w-full gap-4">
                    <div
                      className="w-10 h-10 rounded-full flex items-center justify-center text-xl"
                      style={{
                        backgroundColor: `${getStatusColor(item.is_qualified)}15`,
                      }}
                    >
                      {item.is_qualified ? '✓' : '✗'}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-semibold text-gray-800">
                          {item.master_name}
                        </span>
                        <Tag color={getStatusColor(item.is_qualified)}>
                          {item.is_qualified ? '合格' : '不合格'}
                        </Tag>
                      </div>
                      <div className="text-sm text-gray-500">
                        {formatDate(item.created_at)}
                      </div>
                    </div>
                    <div className="text-right">
                      <div
                        className="text-lg font-bold"
                        style={{ color: getScoreColor(item.overall_score) }}
                      >
                        {formatScore(item.overall_score)}
                      </div>
                      <div className="text-xs text-gray-400">综合评分</div>
                    </div>
                  </div>
                </List.Item>
              )}
            />
          </Card>
        </Col>
      </Row>
    </div>
  );
};
