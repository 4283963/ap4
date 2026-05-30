import React, { useState, useEffect } from 'react';
import {
  Table,
  Card,
  Tag,
  Button,
  Modal,
  Form,
  Input,
  InputNumber,
  Switch,
  Space,
  Popconfirm,
  message,
  Avatar,
  Empty,
  Progress,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  PlusOutlined,
  EditOutlined,
  DeleteOutlined,
  UserOutlined,
} from '@ant-design/icons';
import { masterApi, statsApi, Master, MasterStats } from '../api';
import { formatDate, getScoreColor } from '../utils';

interface MasterFormValues {
  name: string;
  employee_id: string;
  phone: string;
  experience_years: number;
  is_active: boolean;
}

export const MastersPage: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [masters, setMasters] = useState<Master[]>([]);
  const [masterStats, setMasterStats] = useState<MasterStats[]>([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingMaster, setEditingMaster] = useState<Master | null>(null);
  const [form] = Form.useForm<MasterFormValues>();

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [mastersRes, statsRes] = await Promise.all([
        masterApi.list(),
        statsApi.masters(),
      ]);
      setMasters(mastersRes.data);
      setMasterStats(statsRes.data);
    } catch (error) {
      console.error('Failed to load data:', error);
      message.error('加载数据失败');
    } finally {
      setLoading(false);
    }
  };

  const getStatsForMaster = (masterId: number): MasterStats | undefined => {
    return masterStats.find((s) => s.master_id === masterId);
  };

  const handleAdd = () => {
    setEditingMaster(null);
    form.resetFields();
    form.setFieldsValue({ is_active: true, experience_years: 0 });
    setModalVisible(true);
  };

  const handleEdit = (master: Master) => {
    setEditingMaster(master);
    form.setFieldsValue({
      name: master.name,
      employee_id: master.employee_id,
      phone: master.phone || '',
      experience_years: master.experience_years,
      is_active: master.is_active,
    });
    setModalVisible(true);
  };

  const handleDelete = async (id: number) => {
    try {
      await masterApi.delete(id);
      message.success('删除成功');
      loadData();
    } catch (error) {
      console.error('Failed to delete master:', error);
      message.error('删除失败');
    }
  };

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();

      if (editingMaster) {
        await masterApi.update(editingMaster.id, values);
        message.success('更新成功');
      } else {
        await masterApi.create(values);
        message.success('创建成功');
      }

      setModalVisible(false);
      loadData();
    } catch (error) {
      console.error('Failed to submit:', error);
    }
  };

  const columns: ColumnsType<Master> = [
    {
      title: '头像',
      dataIndex: 'avatar',
      key: 'avatar',
      width: 80,
      render: (_, record) => (
        <Avatar
          size={48}
          icon={<UserOutlined />}
          style={{ backgroundColor: '#8b4513' }}
        >
          {record.name.charAt(0)}
        </Avatar>
      ),
    },
    {
      title: '姓名',
      dataIndex: 'name',
      key: 'name',
      width: 120,
      render: (text) => <span className="font-semibold">{text}</span>,
    },
    {
      title: '工号',
      dataIndex: 'employee_id',
      key: 'employee_id',
      width: 120,
      render: (text) => <Tag color="blue">{text}</Tag>,
    },
    {
      title: '电话',
      dataIndex: 'phone',
      key: 'phone',
      width: 150,
      render: (text) => text || '-',
    },
    {
      title: '从业年限',
      dataIndex: 'experience_years',
      key: 'experience_years',
      width: 120,
      render: (years) => `${years} 年`,
    },
    {
      title: '今日捞纸',
      key: 'today_count',
      width: 120,
      render: (_, record) => {
        const stats = getStatsForMaster(record.id);
        return (
          <div className="text-center">
            <span className="text-lg font-bold">{stats?.today_count || 0}</span>
            <span className="text-xs text-gray-500 block">张</span>
          </div>
        );
      },
    },
    {
      title: '今日合格率',
      key: 'today_pass_rate',
      width: 160,
      render: (_, record) => {
        const stats = getStatsForMaster(record.id);
        const rate = stats?.today_pass_rate || 0;
        return (
          <Progress
            percent={rate}
            size="small"
            strokeColor={getScoreColor(rate / 100)}
            format={(percent) => `${percent}%`}
          />
        );
      },
    },
    {
      title: '累计合格率',
      key: 'pass_rate',
      width: 160,
      render: (_, record) => {
        const stats = getStatsForMaster(record.id);
        const rate = stats?.pass_rate || 0;
        return (
          <Progress
            percent={rate}
            size="small"
            strokeColor={getScoreColor(rate / 100)}
            format={(percent) => `${percent}%`}
          />
        );
      },
    },
    {
      title: '状态',
      dataIndex: 'is_active',
      key: 'is_active',
      width: 100,
      render: (active) => (
        <Tag color={active ? 'green' : 'default'}>{active ? '在岗' : '停用'}</Tag>
      ),
    },
    {
      title: '创建时间',
      dataIndex: 'created_at',
      key: 'created_at',
      width: 180,
      render: (date) => formatDate(date),
    },
    {
      title: '操作',
      key: 'action',
      width: 150,
      render: (_, record) => (
        <Space>
          <Button
            type="link"
            icon={<EditOutlined />}
            onClick={() => handleEdit(record)}
          >
            编辑
          </Button>
          <Popconfirm
            title="确认删除?"
            description="删除后该师傅将被停用，历史记录仍保留"
            onConfirm={() => handleDelete(record.id)}
            okText="确认"
            cancelText="取消"
          >
            <Button type="link" danger icon={<DeleteOutlined />}>
              删除
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-800 mb-2">师傅管理</h2>
          <p className="text-gray-500">管理捞纸师傅信息和手艺数据</p>
        </div>
        <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd} size="large">
          新增师傅
        </Button>
      </div>

      <Card className="border-0">
        <Table
          columns={columns}
          dataSource={masters}
          rowKey="id"
          loading={loading}
          className="paper-table"
          scroll={{ x: 1200 }}
          locale={{
            emptyText: <Empty description="暂无师傅数据" />,
          }}
        />
      </Card>

      <Modal
        title={editingMaster ? '编辑师傅' : '新增师傅'}
        open={modalVisible}
        onCancel={() => setModalVisible(false)}
        footer={null}
        width={500}
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleSubmit}
          initialValues={{ is_active: true, experience_years: 0 }}
        >
          <Form.Item
            name="name"
            label="姓名"
            rules={[{ required: true, message: '请输入姓名' }]}
          >
            <Input placeholder="请输入师傅姓名" maxLength={50} />
          </Form.Item>

          <Form.Item
            name="employee_id"
            label="工号"
            rules={[{ required: true, message: '请输入工号' }]}
          >
            <Input placeholder="请输入工号" maxLength={20} />
          </Form.Item>

          <Form.Item name="phone" label="联系电话">
            <Input placeholder="请输入联系电话" maxLength={20} />
          </Form.Item>

          <Form.Item
            name="experience_years"
            label="从业年限"
            rules={[{ required: true, message: '请输入从业年限' }]}
          >
            <InputNumber
              min={0}
              max={60}
              className="w-full"
              placeholder="请输入从业年限"
              addonAfter="年"
            />
          </Form.Item>

          <Form.Item name="is_active" label="状态" valuePropName="checked">
            <Switch checkedChildren="在岗" unCheckedChildren="停用" />
          </Form.Item>

          <Form.Item className="mb-0 pt-4">
            <Space className="w-full justify-end">
              <Button onClick={() => setModalVisible(false)}>取消</Button>
              <Button type="primary" htmlType="submit">
                {editingMaster ? '保存' : '创建'}
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};
