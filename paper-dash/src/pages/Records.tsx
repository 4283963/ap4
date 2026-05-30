import React, { useState, useEffect } from 'react';
import {
  Table,
  Card,
  Tag,
  Space,
  Button,
  DatePicker,
  Select,
  Modal,
  Image,
  Descriptions,
  Progress,
  Spin,
  Empty,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { EyeOutlined, SearchOutlined, ReloadOutlined } from '@ant-design/icons';
import dayjs, { Dayjs } from 'dayjs';
import { recordApi, masterApi, PaperRecord, Master } from '../api';
import { formatScore, getScoreColor, getStatusColor, getStatusText, formatDate } from '../utils';

const { RangePicker } = DatePicker;
const { Option } = Select;

export const RecordsPage: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [records, setRecords] = useState<PaperRecord[]>([]);
  const [masters, setMasters] = useState<Master[]>([]);
  const [selectedRecord, setSelectedRecord] = useState<PaperRecord | null>(null);
  const [modalVisible, setModalVisible] = useState(false);

  const [filters, setFilters] = useState({
    master_id: undefined as number | undefined,
    is_qualified: undefined as boolean | undefined,
    dateRange: null as [Dayjs, Dayjs] | null,
  });

  useEffect(() => {
    loadMasters();
    loadRecords();
  }, []);

  const loadMasters = async () => {
    try {
      const response = await masterApi.list({ is_active: true });
      setMasters(response.data);
    } catch (error) {
      console.error('Failed to load masters:', error);
    }
  };

  const loadRecords = async () => {
    setLoading(true);
    try {
      const params: any = { limit: 100 };
      if (filters.master_id) params.master_id = filters.master_id;
      if (filters.is_qualified !== undefined) params.is_qualified = filters.is_qualified;
      if (filters.dateRange) {
        params.date_from = filters.dateRange[0].format('YYYY-MM-DD');
        params.date_to = filters.dateRange[1].format('YYYY-MM-DD');
      }

      const response = await recordApi.list(params);
      setRecords(response.data);
    } catch (error) {
      console.error('Failed to load records:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = () => {
    loadRecords();
  };

  const handleReset = () => {
    setFilters({
      master_id: undefined,
      is_qualified: undefined,
      dateRange: null,
    });
  };

  const showDetail = (record: PaperRecord) => {
    setSelectedRecord(record);
    setModalVisible(true);
  };

  const columns: ColumnsType<PaperRecord> = [
    {
      title: 'ID',
      dataIndex: 'id',
      key: 'id',
      width: 80,
    },
    {
      title: '照片',
      dataIndex: 'image_path',
      key: 'image',
      width: 100,
      render: (path: string) => (
        <Image
          width={60}
          height={60}
          src={recordApi.getImageUrl(path)}
          style={{ borderRadius: 4, objectFit: 'cover' }}
        />
      ),
    },
    {
      title: '师傅',
      dataIndex: ['master', 'name'],
      key: 'master_name',
      width: 120,
      render: (_, record) => record.master?.name || `ID: ${record.master_id}`,
    },
    {
      title: '综合评分',
      dataIndex: 'overall_score',
      key: 'overall_score',
      width: 120,
      sorter: (a, b) => a.overall_score - b.overall_score,
      render: (score: number) => (
        <span className="font-semibold" style={{ color: getScoreColor(score) }}>
          {formatScore(score)}
        </span>
      ),
    },
    {
      title: '厚度均匀度',
      dataIndex: 'thickness_uniformity',
      key: 'thickness',
      width: 120,
      render: (score: number) => (
        <Progress
          percent={Math.round(score * 100)}
          size="small"
          strokeColor={getScoreColor(score)}
          showInfo={false}
        />
      ),
    },
    {
      title: '黏稠度',
      dataIndex: 'viscosity_score',
      key: 'viscosity',
      width: 120,
      render: (score: number) => (
        <Progress
          percent={Math.round(score * 100)}
          size="small"
          strokeColor={getScoreColor(score)}
          showInfo={false}
        />
      ),
    },
    {
      title: '水流状态',
      dataIndex: 'water_flow_score',
      key: 'water_flow',
      width: 120,
      render: (score: number) => (
        <Progress
          percent={Math.round(score * 100)}
          size="small"
          strokeColor={getScoreColor(score)}
          showInfo={false}
        />
      ),
    },
    {
      title: '状态',
      dataIndex: 'is_qualified',
      key: 'is_qualified',
      width: 100,
      filters: [
        { text: '合格', value: true },
        { text: '不合格', value: false },
      ],
      onFilter: (value, record) => record.is_qualified === value,
      render: (qualified: boolean) => (
        <Tag color={getStatusColor(qualified)}>{getStatusText(qualified)}</Tag>
      ),
    },
    {
      title: '时间',
      dataIndex: 'created_at',
      key: 'created_at',
      width: 180,
      sorter: (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime(),
      render: (date: string) => formatDate(date),
    },
    {
      title: '操作',
      key: 'action',
      width: 100,
      render: (_, record) => (
        <Button type="link" icon={<EyeOutlined />} onClick={() => showDetail(record)}>
          详情
        </Button>
      ),
    },
  ];

  const stats = {
    total: records.length,
    qualified: records.filter((r) => r.is_qualified).length,
    passRate:
      records.length > 0
        ? ((records.filter((r) => r.is_qualified).length / records.length) * 100).toFixed(1)
        : '0',
    avgScore:
      records.length > 0
        ? formatScore(records.reduce((sum, r) => sum + r.overall_score, 0) / records.length)
        : '0%',
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-800 mb-2">捞纸记录</h2>
        <p className="text-gray-500">查看和管理所有捞纸质量检测记录</p>
      </div>

      <Card className="border-0">
        <Space direction="vertical" size="large" className="w-full">
          <div className="flex flex-wrap gap-4 items-end">
            <div>
              <label className="block text-sm text-gray-500 mb-1">师傅</label>
              <Select
                placeholder="选择师傅"
                style={{ width: 180 }}
                allowClear
                value={filters.master_id}
                onChange={(value) => setFilters({ ...filters, master_id: value })}
              >
                {masters.map((m) => (
                  <Option key={m.id} value={m.id}>
                    {m.name} ({m.employee_id})
                  </Option>
                ))}
              </Select>
            </div>
            <div>
              <label className="block text-sm text-gray-500 mb-1">状态</label>
              <Select
                placeholder="选择状态"
                style={{ width: 150 }}
                allowClear
                value={filters.is_qualified}
                onChange={(value) => setFilters({ ...filters, is_qualified: value })}
              >
                <Option value={true}>合格</Option>
                <Option value={false}>不合格</Option>
              </Select>
            </div>
            <div>
              <label className="block text-sm text-gray-500 mb-1">时间范围</label>
              <RangePicker
                value={filters.dateRange as any}
                onChange={(dates) =>
                  setFilters({ ...filters, dateRange: dates as [Dayjs, Dayjs] | null })
                }
              />
            </div>
            <div className="flex gap-2">
              <Button type="primary" icon={<SearchOutlined />} onClick={handleSearch}>
                搜索
              </Button>
              <Button icon={<ReloadOutlined />} onClick={handleReset}>
                重置
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-4 gap-4">
            <div className="bg-paper-50 rounded-lg p-4">
              <p className="text-sm text-gray-500">总记录数</p>
              <p className="text-2xl font-bold text-gray-800">{stats.total}</p>
            </div>
            <div className="bg-green-50 rounded-lg p-4">
              <p className="text-sm text-gray-500">合格数</p>
              <p className="text-2xl font-bold text-green-600">{stats.qualified}</p>
            </div>
            <div className="bg-blue-50 rounded-lg p-4">
              <p className="text-sm text-gray-500">合格率</p>
              <p className="text-2xl font-bold text-blue-600">{stats.passRate}%</p>
            </div>
            <div className="bg-purple-50 rounded-lg p-4">
              <p className="text-sm text-gray-500">平均评分</p>
              <p className="text-2xl font-bold text-purple-600">{stats.avgScore}</p>
            </div>
          </div>

          <Table
            columns={columns}
            dataSource={records}
            rowKey="id"
            loading={loading}
            className="paper-table"
            scroll={{ x: 1200 }}
            locale={{
              emptyText: <Empty description="暂无记录" />,
            }}
          />
        </Space>
      </Card>

      <Modal
        title="记录详情"
        open={modalVisible}
        onCancel={() => setModalVisible(false)}
        footer={null}
        width={800}
      >
        {selectedRecord && (
          <div className="space-y-6">
            <div className="flex gap-6">
              <Image
                width={300}
                height={225}
                src={recordApi.getImageUrl(selectedRecord.image_path)}
                style={{ borderRadius: 8 }}
              />
              <div className="flex-1">
                <Descriptions column={1} size="small">
                  <Descriptions.Item label="师傅">
                    {selectedRecord.master?.name || `ID: ${selectedRecord.master_id}`}
                  </Descriptions.Item>
                  <Descriptions.Item label="工号">
                    {selectedRecord.master?.employee_id || '-'}
                  </Descriptions.Item>
                  <Descriptions.Item label="状态">
                    <Tag color={getStatusColor(selectedRecord.is_qualified)}>
                      {getStatusText(selectedRecord.is_qualified)}
                    </Tag>
                  </Descriptions.Item>
                  <Descriptions.Item label="时间">
                    {formatDate(selectedRecord.created_at)}
                  </Descriptions.Item>
                </Descriptions>
              </div>
            </div>

            <Card title="评分详情" size="small">
              <div className="grid grid-cols-4 gap-4">
                <div className="text-center">
                  <p className="text-3xl font-bold" style={{ color: getScoreColor(selectedRecord.overall_score) }}>
                    {formatScore(selectedRecord.overall_score)}
                  </p>
                  <p className="text-sm text-gray-500 mt-1">综合评分</p>
                </div>
                <div className="text-center">
                  <Progress
                    type="circle"
                    percent={Math.round(selectedRecord.thickness_uniformity * 100)}
                    size={80}
                    strokeColor={getScoreColor(selectedRecord.thickness_uniformity)}
                  />
                  <p className="text-sm text-gray-500 mt-1">厚度均匀度</p>
                </div>
                <div className="text-center">
                  <Progress
                    type="circle"
                    percent={Math.round(selectedRecord.viscosity_score * 100)}
                    size={80}
                    strokeColor={getScoreColor(selectedRecord.viscosity_score)}
                  />
                  <p className="text-sm text-gray-500 mt-1">黏稠度</p>
                </div>
                <div className="text-center">
                  <Progress
                    type="circle"
                    percent={Math.round(selectedRecord.water_flow_score * 100)}
                    size={80}
                    strokeColor={getScoreColor(selectedRecord.water_flow_score)}
                  />
                  <p className="text-sm text-gray-500 mt-1">水流状态</p>
                </div>
              </div>
            </Card>

            <Card title="分析结果" size="small">
              <p className="text-gray-600 leading-relaxed">
                {selectedRecord.analysis_result}
              </p>
            </Card>
          </div>
        )}
      </Modal>
    </div>
  );
};
